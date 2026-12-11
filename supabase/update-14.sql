-- update-14: customer self-confirm, upsell, IP + network protection, assignment, tags, back coupons, daily report, video, referrals
alter table public.orders add column if not exists ip text;
alter table public.orders add column if not exists assigned_to text;
alter table public.orders add column if not exists tag text;
alter table public.orders add column if not exists upsell_of uuid;
alter table public.orders add column if not exists back_code text;
alter table public.products add column if not exists video_url text;
alter table public.stores add column if not exists referred_by text;

-- ===== 1. Customer confirms / cancels from a link =====
create or replace function public.order_public(p_id uuid) returns table(store_name text, slug text, color text, customer_name text, product_name text, variant text, qty integer, total integer, status text, wilaya integer, commune text)
language sql stable security definer set search_path = public as $$
  select s.name, s.slug, s.color, o.customer_name, o.product_name, o.variant, o.qty, o.total, o.status::text, o.wilaya::integer, o.commune
  from public.orders o join public.stores s on s.id = o.store_id where o.id = p_id and o.created_at > now() - interval '30 days';
$$;
grant execute on function public.order_public(uuid) to anon, authenticated;
create or replace function public.customer_confirm(p_id uuid, p_ok boolean) returns text
language plpgsql security definer set search_path = public as $$
declare st text;
begin
  select status::text into st from public.orders where id = p_id and created_at > now() - interval '30 days';
  if st is null then raise exception 'الطلبية غير موجودة'; end if;
  if st not in ('pending','no_answer','postponed') then return st; end if;
  update public.orders set status = (case when p_ok then 'confirmed' else 'cancelled' end),
    staff_note = trim(coalesce(staff_note,'') || ' ' || case when p_ok then '✅ الزبون أكّد بالرابط' else '❌ الزبون ألغى بالرابط' end)
  where id = p_id;
  return case when p_ok then 'confirmed' else 'cancelled' end;
end $$;
grant execute on function public.customer_confirm(uuid, boolean) to anon, authenticated;

-- ===== 3. IP capture/blocking + auto-assign =====
create table if not exists public.blocked_ips (store_id uuid not null references public.stores(id) on delete cascade default public.my_store_id(), ip text not null, created_at timestamptz default now(), primary key (store_id, ip));
alter table public.blocked_ips enable row level security;
drop policy if exists blocked_ips_owner on public.blocked_ips;
create policy blocked_ips_owner on public.blocked_ips for all to authenticated using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());
grant select, insert, delete on public.blocked_ips to authenticated;

create or replace function public.order_before_insert() returns trigger language plpgsql security definer set search_path = public as $$
declare h json; th jsonb; who text;
begin
  begin h := current_setting('request.headers', true)::json; exception when others then h := null; end;
  if h is not null then new.ip := left(trim(split_part(coalesce(h->>'x-forwarded-for', h->>'x-real-ip', ''), ',', 1)), 60); end if;
  if new.ip is not null and new.ip <> '' and exists (select 1 from public.blocked_ips where store_id = new.store_id and ip = new.ip) then
    raise exception 'تعذر إرسال الطلب، تواصل مع المتجر'; end if;
  select theme into th from public.stores where id = new.store_id;
  if coalesce(th->>'ip_limit','') ~ '^[0-9]+$' and (th->>'ip_limit')::int > 0 and new.ip is not null and new.ip <> '' and new.upsell_of is null and coalesce(new.note,'') not like '%[سلة]%'
     and (select count(*) from public.orders where store_id = new.store_id and ip = new.ip and created_at > now() - interval '24 hours') >= (th->>'ip_limit')::int then
    raise exception 'تم استلام طلبك من قبل، سنتصل بك قريبا'; end if;
  if new.assigned_to is null and coalesce(th->>'auto_assign','false') = 'true' then
    select s.email into who from public.staff s where s.store_id = new.store_id
      order by (select count(*) from public.orders x where x.store_id = new.store_id and x.assigned_to = s.email and x.created_at > now() - interval '24 hours'), s.created_at limit 1;
    new.assigned_to := who;
  end if;
  return new;
end $$;
drop trigger if exists order_before_insert on public.orders;
create trigger order_before_insert before insert on public.orders for each row execute function public.order_before_insert();

-- network history: returns across ALL TajerDZ stores (counts only, no store names)
create or replace function public.network_risk(p_phones text[]) returns table(phone text, stores integer, returned integer, delivered integer)
language sql stable security definer set search_path = public as $$
  select o.phone, count(distinct o.store_id)::int, count(*) filter (where o.status in ('returned'))::int, count(*) filter (where o.status = 'delivered')::int
  from public.orders o where public.my_store_id() is not null and o.phone = any(p_phones[1:500]) and o.store_id <> public.my_store_id()
  group by o.phone;
$$;
grant execute on function public.network_risk(text[]) to authenticated;

-- ===== 10. Coupon for returning customers when an order is delivered =====
create or replace function public.order_back_coupon() returns trigger language plpgsql security definer set search_path = public as $$
declare pct integer; c text;
begin
  if new.status = 'delivered' and old.status is distinct from 'delivered' and new.back_code is null then
    select (theme->>'back_pct')::int into pct from public.stores where id = new.store_id and coalesce(theme->>'back_pct','') ~ '^[0-9]+$';
    if pct between 1 and 90 then
      c := 'BACK' || upper(substr(md5(new.id::text), 1, 5));
      insert into public.coupons (store_id, code, kind, value, max_uses) values (new.store_id, c, 'percent', pct, 1) on conflict do nothing;
      update public.orders set back_code = c where id = new.id;
    end if;
  end if;
  return null;
end $$;
drop trigger if exists order_back_coupon on public.orders;
create trigger order_back_coupon after update of status on public.orders for each row execute function public.order_back_coupon();

-- ===== 7. Daily Telegram report (21:00 Algeria = 20:00 UTC) =====
create or replace function public.daily_reports() returns void language plpgsql security definer set search_path = public as $$
declare r record; tok text; n int; c int; d int; ret int; rev bigint;
begin
  for r in select s.id, s.name, sc.tg_chat, sc.tg_token from public.stores s join public.store_secrets sc on sc.store_id = s.id
           where sc.tg_chat is not null and coalesce((s.theme->>'daily_report')::boolean, true) loop
    tok := coalesce(r.tg_token, public._cfg('tg_bot'));
    continue when tok is null or tok !~ '^[0-9]+:[A-Za-z0-9_-]+$';
    select count(*), count(*) filter (where status in ('confirmed','shipped','delivered')) into n, c from public.orders where store_id = r.id and created_at > now() - interval '24 hours';
    select count(*) filter (where status = 'delivered'), count(*) filter (where status = 'returned'), coalesce(sum(total - delivery_fee) filter (where status = 'delivered'),0)
      into d, ret, rev from public.orders where store_id = r.id and updated_at > now() - interval '24 hours';
    perform net.http_post(url := 'https://api.telegram.org/bot' || tok || '/sendMessage', headers := '{"Content-Type":"application/json"}'::jsonb,
      body := jsonb_build_object('chat_id', r.tg_chat, 'parse_mode', 'HTML', 'text',
        '📊 <b>تقرير اليوم — ' || r.name || '</b>' || chr(10) || chr(10) || '🛒 طلبيات جديدة: <b>' || n || '</b>' || chr(10) || '✅ تأكدت: <b>' || c || '</b>' || chr(10) ||
        '🎁 تسلّمت: <b>' || d || '</b>' || chr(10) || '↩️ رجعت: <b>' || ret || '</b>' || chr(10) || '💰 مبيعات مسلّمة: <b>' || rev || ' دج</b>'));
  end loop;
end $$;
alter table public.orders add column if not exists updated_at timestamptz default now();
create or replace function public.touch_order() returns trigger language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists touch_order on public.orders;
create trigger touch_order before update on public.orders for each row execute function public.touch_order();
do $$ begin
  create extension if not exists pg_cron;
  perform cron.unschedule('tajer-daily') where exists (select 1 from cron.job where jobname = 'tajer-daily');
  perform cron.schedule('tajer-daily', '0 20 * * *', 'select public.daily_reports()');
exception when others then raise notice 'pg_cron not available: %', sqlerrm; end $$;

-- ===== 15. Referrals =====
create or replace function public.my_referrals() returns table(total integer, paid integer)
language sql stable security definer set search_path = public as $$
  select count(*)::int, count(*) filter (where paid_until > created_at + interval '10 days')::int
  from public.stores where referred_by = (select slug from public.stores where owner_id = auth.uid() limit 1);
$$;
grant execute on function public.my_referrals() to authenticated;

notify pgrst, 'reload schema';
