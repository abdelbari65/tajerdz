-- fix-all: update-2..10 (safe to re-run)

-- ===== update-2 =====
-- TajerDZ — التحديث 2: العروض، المتغيرات، التوصيل (Yalidine)، التتبع
-- انسخ هاد الملف كامل وحطو فـ Supabase ← SQL Editor ← Run (تقدر تعاودو بلا مشكل)

alter table public.products add column if not exists offers jsonb not null default '[]';
alter table public.products add column if not exists variants jsonb not null default '[]';
alter table public.orders add column if not exists variant text;
alter table public.orders add column if not exists offer_label text;
alter table public.orders add column if not exists carrier text;
alter table public.orders add column if not exists tracking text;
alter table public.stores add column if not exists from_wilaya smallint check (from_wilaya between 1 and 58);

-- مفاتيح شركة التوصيل (سرية: غير صاحب المتجر يشوفها)
create table if not exists public.store_secrets (
  store_id uuid primary key references public.stores(id) on delete cascade,
  yalidine_id text,
  yalidine_token text,
  updated_at timestamptz not null default now()
);
alter table public.store_secrets enable row level security;
drop policy if exists secrets_owner on public.store_secrets;
drop policy if exists secrets_owner on public.store_secrets;
create policy secrets_owner on public.store_secrets for all to authenticated
  using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());
grant select, insert, update, delete on public.store_secrets to authenticated;

-- المجموع يبقى صحيح مع العروض
create or replace function public.protect_order() returns trigger
language plpgsql as $$
begin
  new.store_id := old.store_id; new.product_id := old.product_id;
  new.product_name := old.product_name; new.unit_price := old.unit_price;
  new.created_at := old.created_at; new.offer_label := old.offer_label; new.variant := old.variant;
  if new.qty is distinct from old.qty then
    new.offer_label := null;
    new.total := new.unit_price * new.qty + new.delivery_fee;
  else
    new.total := old.total - old.delivery_fee + new.delivery_fee;
  end if;
  return new;
end $$;

create or replace function public.place_order_v2(
  p_product uuid, p_qty integer, p_name text, p_phone text,
  p_wilaya integer, p_commune text, p_address text,
  p_delivery_type text, p_note text, p_variant text, p_offer integer
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  pr public.products; st public.stores; fee integer; oid uuid; recent integer;
  off jsonb; subtotal integer; unit integer; olabel text;
begin
  select * into pr from public.products where id = p_product and active;
  if not found then raise exception 'المنتج غير متوفر'; end if;
  select * into st from public.stores where id = pr.store_id;
  if not public.store_open(st) then raise exception 'المتجر مغلق حاليا'; end if;

  if p_offer is not null then
    off := pr.offers -> p_offer;
    if off is null then raise exception 'العرض غير متوفر'; end if;
    p_qty := (off ->> 'qty')::integer;
    subtotal := (off ->> 'price')::integer;
    if p_qty is null or p_qty < 1 or subtotal is null or subtotal < 0 then raise exception 'العرض غير صحيح'; end if;
    unit := round(subtotal::numeric / p_qty);
    olabel := left(coalesce(off ->> 'label', p_qty || ' قطع'), 80);
  else
    if p_qty is null or p_qty < 1 or p_qty > 50 then raise exception 'الكمية غير صحيحة'; end if;
    unit := pr.price; subtotal := pr.price * p_qty;
  end if;

  p_phone := regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g');
  if p_phone ~ '^213[5-7][0-9]{8}$' then p_phone := '0' || substr(p_phone, 4); end if;
  if p_phone !~ '^0[5-7][0-9]{8}$' then raise exception 'رقم الهاتف غير صحيح'; end if;
  if char_length(trim(coalesce(p_name,''))) < 2 then raise exception 'الاسم مطلوب'; end if;
  if char_length(trim(coalesce(p_commune,''))) < 2 then raise exception 'البلدية مطلوبة'; end if;
  if p_wilaya is null or p_wilaya < 1 or p_wilaya > 58 then raise exception 'الولاية غير صحيحة'; end if;
  if p_delivery_type not in ('home','desk') then raise exception 'نوع التوصيل غير صحيح'; end if;
  if st.require_address and p_delivery_type = 'home' and char_length(trim(coalesce(p_address,''))) < 3 then
    raise exception 'العنوان مطلوب'; end if;
  if jsonb_array_length(pr.variants) > 0 and char_length(trim(coalesce(p_variant,''))) = 0 then
    raise exception 'اختر المقاس/اللون'; end if;

  if exists (select 1 from public.blacklist where store_id = st.id and phone = p_phone) then
    raise exception 'تعذر إرسال الطلب، تواصل مع المتجر'; end if;
  select count(*) into recent from public.orders
    where store_id = st.id and phone = p_phone and created_at > now() - interval '24 hours';
  if recent >= st.max_orders_per_day then
    raise exception 'تم استلام طلبك من قبل، سنتصل بك قريبا'; end if;

  select case when p_delivery_type = 'home' then home_fee else desk_fee end into fee
    from public.delivery_fees where store_id = st.id and wilaya = p_wilaya;
  if found and fee is null then raise exception 'هذا النوع من التوصيل غير متوفر لهذه الولاية'; end if;
  fee := coalesce(fee, 0);

  insert into public.orders (store_id, product_id, product_name, unit_price, qty, delivery_type,
    delivery_fee, total, customer_name, phone, wilaya, commune, address, note, variant, offer_label)
  values (st.id, pr.id, pr.name, unit, p_qty, p_delivery_type, fee,
    subtotal + fee, trim(p_name), p_phone, p_wilaya, trim(p_commune),
    nullif(trim(coalesce(p_address,'')),''), nullif(trim(coalesce(p_note,'')),''),
    nullif(left(trim(coalesce(p_variant,'')),120),''), olabel)
  returning id into oid;
  return oid;
end $$;
grant execute on function public.place_order_v2(uuid,integer,text,text,integer,text,text,text,text,text,integer) to anon, authenticated;

notify pgrst, 'reload schema';

-- ===== update-3 =====
-- TajerDZ update 3: form builder, coupons, abandoned carts, stock, new statuses, free shipping
alter table public.stores add column if not exists form jsonb not null default '{}'::jsonb;
alter table public.stores add column if not exists free_ship_over integer;
alter table public.products add column if not exists stock integer;
alter table public.orders add column if not exists discount integer not null default 0;
alter table public.orders add column if not exists coupon text;
alter table public.orders add column if not exists phone2 text;
alter table public.orders add column if not exists source text;
alter table public.orders add column if not exists attempts integer not null default 0;
alter table public.orders add column if not exists staff_note text;

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending','no_answer','postponed','confirmed','shipped','delivered','returned','cancelled'));

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  code text not null,
  kind text not null default 'percent' check (kind in ('percent','fixed')),
  value integer not null check (value > 0),
  max_uses integer,
  used integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (store_id, code)
);
alter table public.coupons enable row level security;
drop policy if exists coupons_owner on public.coupons;
drop policy if exists coupons_owner on public.coupons;
create policy coupons_owner on public.coupons for all to authenticated
  using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());
grant select, insert, update, delete on public.coupons to authenticated;

create table if not exists public.abandoned (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text, name text, phone text not null, wilaya integer,
  converted boolean not null default false,
  created_at timestamptz not null default now(),
  unique (store_id, phone, product_id)
);
alter table public.abandoned enable row level security;
drop policy if exists abandoned_owner on public.abandoned;
drop policy if exists abandoned_owner on public.abandoned;
create policy abandoned_owner on public.abandoned for all to authenticated
  using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());
grant select, update, delete on public.abandoned to authenticated;

create or replace function public.save_abandoned(p_product uuid, p_name text, p_phone text, p_wilaya integer)
returns void language plpgsql security definer set search_path = public as $$
declare pr public.products;
begin
  p_phone := regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g');
  if p_phone ~ '^213[5-7][0-9]{8}$' then p_phone := '0' || substr(p_phone, 4); end if;
  if p_phone !~ '^0[5-7][0-9]{8}$' then return; end if;
  select * into pr from public.products where id = p_product and active;
  if not found then return; end if;
  if exists (select 1 from public.orders where store_id = pr.store_id and phone = p_phone and product_id = pr.id
             and created_at > now() - interval '3 days') then return; end if;
  insert into public.abandoned (store_id, product_id, product_name, name, phone, wilaya)
  values (pr.store_id, pr.id, pr.name, left(trim(coalesce(p_name,'')),80), p_phone,
          case when p_wilaya between 1 and 58 then p_wilaya end)
  on conflict (store_id, phone, product_id) do update
    set name = excluded.name, wilaya = coalesce(excluded.wilaya, abandoned.wilaya), created_at = now(), converted = false;
end $$;
grant execute on function public.save_abandoned(uuid,text,text,integer) to anon, authenticated;

create or replace function public.check_coupon(p_store uuid, p_code text)
returns table(kind text, value integer) language sql security definer set search_path = public as $$
  select kind, value from public.coupons
  where store_id = p_store and code = upper(trim(p_code)) and active and (max_uses is null or used < max_uses);
$$;
grant execute on function public.check_coupon(uuid,text) to anon, authenticated;

create or replace function public.protect_order() returns trigger
language plpgsql as $$
begin
  new.store_id := old.store_id; new.product_id := old.product_id;
  new.product_name := old.product_name; new.unit_price := old.unit_price;
  new.created_at := old.created_at; new.offer_label := old.offer_label; new.variant := old.variant;
  new.discount := old.discount; new.coupon := old.coupon; new.source := old.source;
  if new.qty is distinct from old.qty then
    new.offer_label := null;
    new.total := greatest(0, new.unit_price * new.qty - new.discount) + new.delivery_fee;
  else
    new.total := old.total - old.delivery_fee + new.delivery_fee;
  end if;
  return new;
end $$;

create or replace function public.place_order_v3(
  p_product uuid, p_qty integer, p_name text, p_phone text,
  p_wilaya integer, p_commune text, p_address text,
  p_delivery_type text, p_note text, p_variant text, p_offer integer,
  p_coupon text, p_phone2 text, p_source text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  pr public.products; st public.stores; fee integer; oid uuid; recent integer;
  off jsonb; subtotal integer; unit integer; olabel text; cp public.coupons; disc integer := 0;
begin
  select * into pr from public.products where id = p_product and active;
  if not found then raise exception 'المنتج غير متوفر'; end if;
  select * into st from public.stores where id = pr.store_id;
  if not public.store_open(st) then raise exception 'المتجر مغلق حاليا'; end if;

  if p_offer is not null then
    off := pr.offers -> p_offer;
    if off is null then raise exception 'العرض غير متوفر'; end if;
    p_qty := (off ->> 'qty')::integer;
    subtotal := (off ->> 'price')::integer;
    if p_qty is null or p_qty < 1 or subtotal is null or subtotal < 0 then raise exception 'العرض غير صحيح'; end if;
    unit := round(subtotal::numeric / p_qty);
    olabel := left(coalesce(off ->> 'label', p_qty || ' قطع'), 80);
  else
    if p_qty is null or p_qty < 1 or p_qty > 50 then raise exception 'الكمية غير صحيحة'; end if;
    unit := pr.price; subtotal := pr.price * p_qty;
  end if;
  if pr.stock is not null and pr.stock < p_qty then raise exception 'الكمية المطلوبة غير متوفرة في المخزون'; end if;

  p_phone := regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g');
  if p_phone ~ '^213[5-7][0-9]{8}$' then p_phone := '0' || substr(p_phone, 4); end if;
  if p_phone !~ '^0[5-7][0-9]{8}$' then raise exception 'رقم الهاتف غير صحيح'; end if;
  p_phone2 := nullif(regexp_replace(coalesce(p_phone2,''), '[^0-9]', '', 'g'), '');
  if p_phone2 is not null and p_phone2 !~ '^0[2-7][0-9]{8}$' then raise exception 'رقم الهاتف الثاني غير صحيح'; end if;
  if char_length(trim(coalesce(p_name,''))) < 2 then raise exception 'الاسم مطلوب'; end if;
  if char_length(trim(coalesce(p_commune,''))) < 2 then raise exception 'البلدية مطلوبة'; end if;
  if p_wilaya is null or p_wilaya < 1 or p_wilaya > 58 then raise exception 'الولاية غير صحيحة'; end if;
  if p_delivery_type not in ('home','desk') then raise exception 'نوع التوصيل غير صحيح'; end if;
  if st.require_address and p_delivery_type = 'home' and char_length(trim(coalesce(p_address,''))) < 3 then
    raise exception 'العنوان مطلوب'; end if;
  if jsonb_array_length(pr.variants) > 0 and char_length(trim(coalesce(p_variant,''))) = 0 then
    raise exception 'اختر المقاس/اللون'; end if;

  if exists (select 1 from public.blacklist where store_id = st.id and phone = p_phone) then
    raise exception 'تعذر إرسال الطلب، تواصل مع المتجر'; end if;
  select count(*) into recent from public.orders
    where store_id = st.id and phone = p_phone and created_at > now() - interval '24 hours';
  if recent >= st.max_orders_per_day then
    raise exception 'تم استلام طلبك من قبل، سنتصل بك قريبا'; end if;

  if char_length(trim(coalesce(p_coupon,''))) > 0 then
    select * into cp from public.coupons where store_id = st.id and code = upper(trim(p_coupon)) and active
      and (max_uses is null or used < max_uses) for update;
    if not found then raise exception 'كود التخفيض غير صالح'; end if;
    disc := case when cp.kind = 'percent' then round(subtotal * least(cp.value,100) / 100.0) else least(cp.value, subtotal) end;
    update public.coupons set used = used + 1 where id = cp.id;
  end if;

  select case when p_delivery_type = 'home' then home_fee else desk_fee end into fee
    from public.delivery_fees where store_id = st.id and wilaya = p_wilaya;
  if found and fee is null then raise exception 'هذا النوع من التوصيل غير متوفر لهذه الولاية'; end if;
  fee := coalesce(fee, 0);
  if st.free_ship_over is not null and subtotal - disc >= st.free_ship_over then fee := 0; end if;

  insert into public.orders (store_id, product_id, product_name, unit_price, qty, delivery_type,
    delivery_fee, total, customer_name, phone, wilaya, commune, address, note, variant, offer_label,
    discount, coupon, phone2, source)
  values (st.id, pr.id, pr.name, unit, p_qty, p_delivery_type, fee,
    subtotal - disc + fee, trim(p_name), p_phone, p_wilaya, trim(p_commune),
    nullif(trim(coalesce(p_address,'')),''), nullif(left(trim(coalesce(p_note,'')),500),''),
    nullif(left(trim(coalesce(p_variant,'')),120),''), olabel,
    disc, case when disc > 0 then upper(trim(p_coupon)) end, p_phone2, nullif(left(trim(coalesce(p_source,'')),60),''))
  returning id into oid;

  if pr.stock is not null then update public.products set stock = stock - p_qty where id = pr.id; end if;
  update public.abandoned set converted = true where store_id = st.id and phone = p_phone;
  return oid;
end $$;
grant execute on function public.place_order_v3(uuid,integer,text,text,integer,text,text,text,text,text,integer,text,text,text) to anon, authenticated;

notify pgrst, 'reload schema';

-- ===== update-4 =====
-- TajerDZ update 4: Google Sheets, Telegram, Facebook Conversions API, TikTok Events API
-- Requests are sent from inside the database with pg_net, so the tokens never reach the browser.
create extension if not exists pg_net;
create extension if not exists pgcrypto with schema extensions;

alter table public.store_secrets add column if not exists sheets_url text;
alter table public.store_secrets add column if not exists tg_token text;
alter table public.store_secrets add column if not exists tg_chat text;
alter table public.store_secrets add column if not exists fb_capi_token text;
alter table public.store_secrets add column if not exists fb_test_code text;
alter table public.store_secrets add column if not exists tt_token text;
alter table public.store_secrets add column if not exists tt_test_code text;
alter table public.store_secrets add column if not exists tg_status boolean not null default false;

create or replace function public._sha(t text) returns text language sql immutable as $$
  select encode(extensions.digest(lower(trim(t)), 'sha256'), 'hex') $$;

create or replace function public._order_json(o public.orders) returns jsonb language plpgsql stable set search_path = public as $$
begin
  return jsonb_build_object('id', o.id, 'date', to_char(o.created_at at time zone 'Africa/Algiers', 'YYYY-MM-DD HH24:MI'),
    'name', o.customer_name, 'phone', o.phone, 'phone2', o.phone2, 'wilaya', o.wilaya, 'commune', o.commune,
    'address', o.address, 'delivery', case when o.delivery_type = 'home' then 'منزل' else 'مكتب' end,
    'product', o.product_name, 'variant', o.variant, 'offer', o.offer_label, 'qty', o.qty, 'price', o.unit_price,
    'delivery_fee', o.delivery_fee, 'discount', o.discount, 'total', o.total, 'status', o.status, 'note', o.note,
    'source', o.source, 'tracking', o.tracking);
end $$;

create or replace function public.send_order_hooks(p_order uuid, p_meta jsonb default '{}'::jsonb, p_event text default 'new')
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders; st public.stores; sc public.store_secrets; hdr json; ip text; ua text; ts bigint; url text; ph text;
begin
  select * into o from public.orders where id = p_order; if not found then return; end if;
  select * into st from public.stores where id = o.store_id;
  select * into sc from public.store_secrets where store_id = o.store_id; if not found then return; end if;
  begin hdr := nullif(current_setting('request.headers', true), '')::json; exception when others then hdr := null; end;
  ip := trim(split_part(coalesce(hdr ->> 'x-forwarded-for', hdr ->> 'cf-connecting-ip', ''), ',', 1));
  ua := coalesce(p_meta ->> 'ua', hdr ->> 'user-agent');
  ts := extract(epoch from o.created_at)::bigint;
  url := coalesce(p_meta ->> 'url', 'https://tajerdz.vercel.app/s/' || st.slug);
  ph := '213' || substr(o.phone, 2);

  if sc.sheets_url ~ '^https://script\.google\.com/' then
    perform net.http_post(url := sc.sheets_url, body := public._order_json(o) || jsonb_build_object('event', p_event),
      headers := '{"Content-Type":"application/json"}'::jsonb);
  end if;

  if sc.tg_token ~ '^[0-9]+:[A-Za-z0-9_-]+$' and sc.tg_chat is not null and (p_event <> 'update' or sc.tg_status) then
    perform net.http_post(url := 'https://api.telegram.org/bot' || sc.tg_token || '/sendMessage',
      body := jsonb_build_object('chat_id', sc.tg_chat, 'parse_mode', 'HTML', 'text',
        case when p_event <> 'update' then
          case when p_event = 'test' then '🧪 تجربة — ' else '' end || '🛒 <b>طلبية جديدة</b> — ' || st.name || E'\n\n' ||
          '👤 ' || o.customer_name || E'\n📞 ' || o.phone || coalesce(' / ' || o.phone2, '') || E'\n' ||
          '📍 ' || o.wilaya || ' — ' || o.commune || coalesce('، ' || o.address, '') || ' (' || case when o.delivery_type = 'home' then 'منزل' else 'مكتب' end || ')' || E'\n' ||
          '📦 ' || o.product_name || coalesce(' — ' || o.variant, '') || ' ×' || o.qty || coalesce(E'\n🎁 ' || o.offer_label, '') || E'\n' ||
          '💰 <b>' || o.total || ' دج</b>' || case when o.discount > 0 then ' (تخفيض ' || o.discount || ')' else '' end ||
          coalesce(E'\n📝 ' || o.note, '') || coalesce(E'\n🔗 ' || o.source, '')
        else '🔄 ' || o.customer_name || ' (' || o.phone || ') ← <b>' || o.status || '</b>' end),
      headers := '{"Content-Type":"application/json"}'::jsonb);
  end if;

  if p_event <> 'new' then return; end if;

  if sc.fb_capi_token is not null and st.fb_pixel ~ '^\d{5,20}$' then
    perform net.http_post(
      url := 'https://graph.facebook.com/v21.0/' || st.fb_pixel || '/events?access_token=' || sc.fb_capi_token,
      body := jsonb_strip_nulls(jsonb_build_object('test_event_code', nullif(trim(sc.fb_test_code), ''), 'data', jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
        'event_name', 'Purchase', 'event_time', ts, 'event_id', o.id::text, 'action_source', 'website', 'event_source_url', url,
        'user_data', jsonb_strip_nulls(jsonb_build_object(
          'ph', jsonb_build_array(public._sha(ph)),
          'fn', jsonb_build_array(public._sha(split_part(o.customer_name, ' ', 1))),
          'ln', case when position(' ' in trim(o.customer_name)) > 0 then jsonb_build_array(public._sha(substr(trim(o.customer_name), position(' ' in trim(o.customer_name)) + 1))) end,
          'ct', jsonb_build_array(public._sha(o.commune)), 'country', jsonb_build_array(public._sha('dz')),
          'external_id', jsonb_build_array(public._sha(o.phone)),
          'client_ip_address', nullif(ip, ''), 'client_user_agent', ua,
          'fbp', p_meta ->> 'fbp', 'fbc', p_meta ->> 'fbc')),
        'custom_data', jsonb_build_object('currency', 'DZD', 'value', o.total, 'content_type', 'product',
          'content_ids', jsonb_build_array(o.product_id::text), 'content_name', o.product_name, 'num_items', o.qty)))))),
      headers := '{"Content-Type":"application/json"}'::jsonb);
  end if;

  if sc.tt_token is not null and st.tiktok_pixel ~ '^[A-Za-z0-9]{5,30}$' then
    perform net.http_post(url := 'https://business-api.tiktok.com/open_api/v1.3/event/track/',
      body := jsonb_strip_nulls(jsonb_build_object('event_source', 'web', 'event_source_id', st.tiktok_pixel,
        'test_event_code', nullif(trim(sc.tt_test_code), ''),
        'data', jsonb_build_array(jsonb_build_object('event', 'PlaceAnOrder', 'event_time', ts, 'event_id', o.id::text,
          'user', jsonb_strip_nulls(jsonb_build_object('phone', public._sha('+' || ph), 'external_id', public._sha(o.phone),
            'ttclid', p_meta ->> 'ttclid', 'ttp', p_meta ->> 'ttp', 'ip', nullif(ip, ''), 'user_agent', ua)),
          'page', jsonb_build_object('url', url),
          'properties', jsonb_build_object('currency', 'DZD', 'value', o.total, 'content_type', 'product',
            'contents', jsonb_build_array(jsonb_build_object('content_id', o.product_id::text, 'content_name', o.product_name, 'quantity', o.qty, 'price', o.unit_price))))))),
      headers := jsonb_build_object('Content-Type', 'application/json', 'Access-Token', sc.tt_token));
  end if;
end $$;
revoke all on function public.send_order_hooks(uuid, jsonb, text) from public, anon, authenticated;

create or replace function public.place_order_v4(
  p_product uuid, p_qty integer, p_name text, p_phone text, p_wilaya integer, p_commune text, p_address text,
  p_delivery_type text, p_note text, p_variant text, p_offer integer, p_coupon text, p_phone2 text, p_source text, p_meta jsonb
) returns uuid language plpgsql security definer set search_path = public as $$
declare oid uuid;
begin
  oid := public.place_order_v3(p_product, p_qty, p_name, p_phone, p_wilaya, p_commune, p_address, p_delivery_type,
    p_note, p_variant, p_offer, p_coupon, p_phone2, p_source);
  begin perform public.send_order_hooks(oid, coalesce(p_meta, '{}'::jsonb), 'new');
  exception when others then raise warning 'hooks failed: %', sqlerrm; end;
  return oid;
end $$;
grant execute on function public.place_order_v4(uuid,integer,text,text,integer,text,text,text,text,text,integer,text,text,text,jsonb) to anon, authenticated;

create or replace function public.order_status_hook() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status or new.tracking is distinct from old.tracking then
    begin perform public.send_order_hooks(new.id, '{}'::jsonb, 'update');
    exception when others then raise warning 'hooks failed: %', sqlerrm; end;
  end if;
  return null;
end $$;
drop trigger if exists order_status_hook on public.orders;
drop trigger if exists order_status_hook on public.orders;
create trigger order_status_hook after update on public.orders for each row execute function public.order_status_hook();

-- owner test button
create or replace function public.test_hooks() returns text language plpgsql security definer set search_path = public as $$
declare oid uuid;
begin
  select id into oid from public.orders where store_id = public.my_store_id() order by created_at desc limit 1;
  if oid is null then return 'ما كاين حتى طلبية للتجربة'; end if;
  perform public.send_order_hooks(oid, '{}'::jsonb, 'test');
  return 'ok';
exception when others then return sqlerrm;
end $$;
grant execute on function public.test_hooks() to authenticated;

notify pgrst, 'reload schema';

-- ===== update-5 =====
-- TajerDZ update 5: richer products
alter table public.products add column if not exists cost_price integer check (cost_price >= 0);
alter table public.products add column if not exists sku text;
alter table public.products add column if not exists category text;
alter table public.products add column if not exists badge text;
alter table public.products add column if not exists video_url text;
alter table public.products add column if not exists features jsonb not null default '[]'::jsonb;
alter table public.products add column if not exists faq jsonb not null default '[]'::jsonb;
alter table public.products add column if not exists reviews jsonb not null default '[]'::jsonb;
alter table public.products add column if not exists sort integer not null default 0;
notify pgrst, 'reload schema';

-- ===== update-6 =====
-- TajerDZ update 6: payment receipt photo (private storage)
alter table public.payments add column if not exists receipt_path text;
insert into storage.buckets (id, name, public) values ('receipts', 'receipts', false) on conflict (id) do nothing;
drop policy if exists "receipts_upload" on storage.objects;
drop policy if exists "receipts_upload" on storage.objects;
create policy "receipts_upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "receipts_read" on storage.objects;
drop policy if exists "receipts_read" on storage.objects;
create policy "receipts_read" on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
notify pgrst, 'reload schema';

-- ===== update-7 =====
-- TajerDZ update 7: store designer (theme)
alter table public.stores add column if not exists theme jsonb not null default '{}'::jsonb;
notify pgrst, 'reload schema';

-- ===== update-8 =====
-- TajerDZ update 8: upsell after order, A/B testing, landing pages
alter table public.products add column if not exists landing jsonb;

-- ===== A/B testing events =====
create table if not exists public.ab_events (
  id bigint generated always as identity primary key,
  store_id uuid not null references public.stores(id) on delete cascade,
  variant text not null check (variant in ('A','B')),
  kind text not null check (kind in ('view','order')),
  created_at timestamptz not null default now()
);
create index if not exists ab_events_idx on public.ab_events(store_id, variant, kind);
alter table public.ab_events enable row level security;
drop policy if exists ab_owner on public.ab_events;
drop policy if exists ab_owner on public.ab_events;
create policy ab_owner on public.ab_events for select to authenticated using (store_id = public.my_store_id());
drop policy if exists ab_owner_del on public.ab_events;
drop policy if exists ab_owner_del on public.ab_events;
create policy ab_owner_del on public.ab_events for delete to authenticated using (store_id = public.my_store_id());
grant select, delete on public.ab_events to authenticated;

create or replace function public.ab_hit(p_store uuid, p_variant text, p_kind text) returns void
language sql security definer set search_path = public as $$
  insert into public.ab_events(store_id, variant, kind)
  select p_store, p_variant, p_kind where p_variant in ('A','B') and p_kind in ('view','order')
    and exists (select 1 from public.stores where id = p_store);
$$;
grant execute on function public.ab_hit(uuid, text, text) to anon, authenticated;

-- ===== Upsell: add a discounted product to a fresh order (same customer, same shipment) =====
create or replace function public.add_upsell(p_order uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare o public.orders; st public.stores; pr public.products; up jsonb; price int; nid uuid;
begin
  select * into o from public.orders where id = p_order;
  if not found or o.created_at < now() - interval '30 minutes' then raise exception 'انتهت مدة العرض'; end if;
  select * into st from public.stores where id = o.store_id;
  up := st.form -> 'upsell';
  if up is null or coalesce((up ->> 'on')::boolean, false) = false then raise exception 'العرض غير متوفر'; end if;
  select * into pr from public.products where id = (up ->> 'product')::uuid and store_id = o.store_id and active;
  if not found or pr.id = o.product_id then raise exception 'المنتج غير متوفر'; end if;
  if exists (select 1 from public.orders where store_id = o.store_id and phone = o.phone and product_id = pr.id
             and created_at > now() - interval '30 minutes') then raise exception 'تمت إضافته من قبل'; end if;
  price := greatest(0, coalesce(nullif(up ->> 'price', '')::int, pr.price));
  insert into public.orders (store_id, product_id, product_name, unit_price, qty, delivery_type, delivery_fee, total,
    customer_name, phone, phone2, wilaya, commune, address, note, source)
  values (o.store_id, pr.id, pr.name, price, 1, o.delivery_type, 0, price,
    o.customer_name, o.phone, o.phone2, o.wilaya, o.commune, o.address,
    'عرض إضافي — يتبعث مع الطلبية ' || left(o.id::text, 8), o.source)
  returning id into nid;
  begin perform public.send_order_hooks(nid, '{}'::jsonb, 'new'); exception when others then null; end;
  return nid;
end $$;
grant execute on function public.add_upsell(uuid) to anon, authenticated;

notify pgrst, 'reload schema';

-- ===== update-9 =====
-- TajerDZ update 9: one-click Google Sheets (OAuth) + one-click Telegram (platform bot)
alter table public.store_secrets add column if not exists g_token text;   -- encrypted refresh token (only the server can read it)
alter table public.store_secrets add column if not exists g_sheet text;   -- spreadsheet id
alter table public.store_secrets add column if not exists g_email text;
alter table public.store_secrets add column if not exists tg_link text;   -- one-time link code
alter table public.store_secrets add column if not exists tg_link_at timestamptz;
alter table public.store_secrets add column if not exists tg_name text;
alter table public.store_secrets add column if not exists tg_daily boolean not null default false;

-- private platform settings (no grants: only security definer functions read them)
create table if not exists public.app_config (key text primary key, value text);
alter table public.app_config enable row level security;
revoke all on public.app_config from anon, authenticated;
insert into public.app_config(key, value) values ('site_url', 'https://tajerdz.vercel.app') on conflict do nothing;

create or replace function public._cfg(k text) returns text language sql stable security definer set search_path = public as
$$ select value from public.app_config where key = k $$;
revoke all on function public._cfg(text) from public, anon, authenticated;

create or replace function public.set_platform_bot(p_token text, p_name text, p_site text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  insert into public.app_config values ('tg_bot', p_token) on conflict (key) do update set value = excluded.value;
  insert into public.app_config values ('tg_bot_name', p_name) on conflict (key) do update set value = excluded.value;
  insert into public.app_config values ('site_url', p_site) on conflict (key) do update set value = excluded.value;
end $$;
grant execute on function public.set_platform_bot(text, text, text) to authenticated;

-- called by the bot webhook when the merchant presses Start
create or replace function public.tg_claim(p_code text, p_chat text, p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare sid uuid; nm text;
begin
  if length(coalesce(p_code, '')) < 12 then return null; end if;
  update public.store_secrets set tg_chat = p_chat, tg_token = null, tg_name = p_name, tg_link = null, tg_link_at = null
   where tg_link = p_code and tg_link_at > now() - interval '2 hours' returning store_id into sid;
  if sid is null then return null; end if;
  select name into nm from public.stores where id = sid; return nm;
end $$;
grant execute on function public.tg_claim(text, text, text) to anon, authenticated;

create or replace function public.tg_bot_name() returns text language sql stable security definer set search_path = public as
$$ select value from public.app_config where key = 'tg_bot_name' $$;
grant execute on function public.tg_bot_name() to authenticated;

-- wrap the existing hooks: Google Sheets (OAuth) + platform Telegram bot
create or replace function public.send_order_hooks2(p_order uuid, p_meta jsonb default '{}'::jsonb, p_event text default 'new')
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders; st public.stores; sc public.store_secrets; bot text;
begin
  select * into o from public.orders where id = p_order; if not found then return; end if;
  select * into st from public.stores where id = o.store_id;
  select * into sc from public.store_secrets where store_id = o.store_id; if not found then return; end if;
  if sc.g_token is not null and sc.g_sheet is not null then
    perform net.http_post(url := coalesce(public._cfg('site_url'), 'https://tajerdz.vercel.app') || '/api/google/hook',
      body := jsonb_build_object('t', sc.g_token, 'sheet', sc.g_sheet, 'event', p_event, 'o', public._order_json(o)),
      headers := '{"Content-Type":"application/json"}'::jsonb);
  end if;
  bot := public._cfg('tg_bot');
  if sc.tg_token is null and bot is not null and sc.tg_chat is not null and (p_event <> 'update' or sc.tg_status) then
    -- temporarily use the platform bot for the Telegram part of the original function
    update public.store_secrets set tg_token = bot where store_id = o.store_id;
    begin perform public.send_order_hooks(p_order, p_meta, p_event); exception when others then null; end;
    update public.store_secrets set tg_token = null where store_id = o.store_id;
  else
    perform public.send_order_hooks(p_order, p_meta, p_event);
  end if;
end $$;
revoke all on function public.send_order_hooks2(uuid, jsonb, text) from public, anon, authenticated;

create or replace function public.place_order_v4(
  p_product uuid, p_qty integer, p_name text, p_phone text, p_wilaya integer, p_commune text, p_address text,
  p_delivery_type text, p_note text, p_variant text, p_offer integer, p_coupon text, p_phone2 text, p_source text, p_meta jsonb
) returns uuid language plpgsql security definer set search_path = public as $$
declare oid uuid;
begin
  oid := public.place_order_v3(p_product, p_qty, p_name, p_phone, p_wilaya, p_commune, p_address, p_delivery_type,
    p_note, p_variant, p_offer, p_coupon, p_phone2, p_source);
  begin perform public.send_order_hooks2(oid, coalesce(p_meta, '{}'::jsonb), 'new');
  exception when others then raise warning 'hooks failed: %', sqlerrm; end;
  return oid;
end $$;

create or replace function public.order_status_hook() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status or new.tracking is distinct from old.tracking then
    begin perform public.send_order_hooks2(new.id, '{}'::jsonb, 'update');
    exception when others then raise warning 'hooks failed: %', sqlerrm; end;
  end if;
  return null;
end $$;

create or replace function public.test_hooks() returns text language plpgsql security definer set search_path = public as $$
declare oid uuid;
begin
  select id into oid from public.orders where store_id = public.my_store_id() order by created_at desc limit 1;
  if oid is null then return 'ما كاين حتى طلبية للتجربة — دير طلبية تجريبية من متجرك'; end if;
  perform public.send_order_hooks2(oid, '{}'::jsonb, 'test');
  return 'ok';
exception when others then return sqlerrm;
end $$;

-- upsell (update-8) now uses the new hooks too
do $$ begin
  if exists (select 1 from pg_proc where proname = 'add_upsell') then
    execute replace(pg_get_functiondef('public.add_upsell(uuid)'::regprocedure), 'send_order_hooks(nid', 'send_order_hooks2(nid');
  end if;
end $$;

notify pgrst, 'reload schema';

-- ===== update-10 =====
-- TajerDZ update 10: custom Google Sheets columns (send the store's column settings with each order)
create or replace function public.send_order_hooks2(p_order uuid, p_meta jsonb default '{}'::jsonb, p_event text default 'new')
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders; st public.stores; sc public.store_secrets; bot text;
begin
  select * into o from public.orders where id = p_order; if not found then return; end if;
  select * into st from public.stores where id = o.store_id;
  select * into sc from public.store_secrets where store_id = o.store_id; if not found then return; end if;
  if sc.g_token is not null and sc.g_sheet is not null then
    perform net.http_post(url := coalesce(public._cfg('site_url'), 'https://tajerdz.vercel.app') || '/api/google/hook',
      body := jsonb_build_object('t', sc.g_token, 'sheet', sc.g_sheet, 'event', p_event, 'cols', st.form -> 'sheet_cols',
        'o', public._order_json(o)),
      headers := '{"Content-Type":"application/json"}'::jsonb);
  end if;
  bot := public._cfg('tg_bot');
  if sc.tg_token is null and bot is not null and sc.tg_chat is not null and (p_event <> 'update' or sc.tg_status) then
    update public.store_secrets set tg_token = bot where store_id = o.store_id;
    begin perform public.send_order_hooks(p_order, p_meta, p_event); exception when others then null; end;
    update public.store_secrets set tg_token = null where store_id = o.store_id;
  else
    perform public.send_order_hooks(p_order, p_meta, p_event);
  end if;
end $$;
revoke all on function public.send_order_hooks2(uuid, jsonb, text) from public, anon, authenticated;
notify pgrst, 'reload schema';

-- ===== update-11 =====
-- update-11: customer order tracking (public, by phone)
create or replace function public.track_orders(p_slug text, p_phone text)
returns table(code text, created_at timestamptz, status text, product_name text, qty integer, total integer, carrier text, tracking text, wilaya integer)
language sql security definer set search_path = public stable as $$
  select upper(left(o.id::text, 8)), o.created_at, o.status::text, o.product_name, o.qty, o.total, o.carrier, o.tracking, o.wilaya::integer
  from public.orders o join public.stores s on s.id = o.store_id
  where s.slug = lower(p_slug)
    and length(regexp_replace(coalesce(p_phone,''), '\D', '', 'g')) >= 9
    and right(regexp_replace(o.phone, '\D', '', 'g'), 9) = right(regexp_replace(p_phone, '\D', '', 'g'), 9)
    and o.created_at > now() - interval '90 days'
  order by o.created_at desc limit 10;
$$;
grant execute on function public.track_orders(text, text) to anon, authenticated;

-- ===== update-12 =====
-- update-12: Snapchat pixel + Conversions API (and later batches)
alter table public.stores add column if not exists snap_pixel text;
alter table public.store_secrets add column if not exists snap_token text;

create or replace function public.send_snap(p_order uuid, p_meta jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare o public.orders; st public.stores; sc public.store_secrets; hdr json; ip text; ph text;
begin
  select * into o from public.orders where id = p_order; if not found then return; end if;
  select * into st from public.stores where id = o.store_id;
  select * into sc from public.store_secrets where store_id = o.store_id;
  if sc.snap_token is null or coalesce(st.snap_pixel, '') !~ '^[A-Za-z0-9-]{8,60}$' then return; end if;
  begin hdr := nullif(current_setting('request.headers', true), '')::json; exception when others then hdr := null; end;
  ip := trim(split_part(coalesce(hdr ->> 'x-forwarded-for', hdr ->> 'cf-connecting-ip', ''), ',', 1));
  ph := '213' || substr(regexp_replace(o.phone, '\D', '', 'g'), 2);
  perform net.http_post(
    url := 'https://tr.snapchat.com/v3/' || st.snap_pixel || '/events?access_token=' || sc.snap_token,
    body := jsonb_build_object('data', jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'event_name', 'PURCHASE', 'action_source', 'WEB', 'event_time', (extract(epoch from o.created_at) * 1000)::bigint, 'event_id', o.id::text,
      'event_source_url', coalesce(p_meta ->> 'url', 'https://tajerdz.vercel.app/s/' || st.slug),
      'user_data', jsonb_strip_nulls(jsonb_build_object('ph', jsonb_build_array(public._sha(ph)), 'external_id', jsonb_build_array(public._sha(o.phone)),
        'client_ip_address', nullif(ip, ''), 'client_user_agent', coalesce(p_meta ->> 'ua', hdr ->> 'user-agent'))),
      'custom_data', jsonb_build_object('currency', 'DZD', 'value', o.total, 'order_id', o.id::text, 'num_items', o.qty,
        'content_ids', jsonb_build_array(o.product_id::text)))))),
    headers := '{"Content-Type":"application/json"}'::jsonb);
end $$;
revoke all on function public.send_snap(uuid, jsonb) from public, anon, authenticated;

-- call Snapchat after the existing hooks (new orders only)
create or replace function public.send_order_hooks2(p_order uuid, p_meta jsonb default '{}'::jsonb, p_event text default 'new')
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders; st public.stores; sc public.store_secrets; bot text;
begin
  select * into o from public.orders where id = p_order; if not found then return; end if;
  select * into st from public.stores where id = o.store_id;
  select * into sc from public.store_secrets where store_id = o.store_id; if not found then return; end if;
  if sc.g_token is not null and sc.g_sheet is not null then
    perform net.http_post(url := coalesce(public._cfg('site_url'), 'https://tajerdz.vercel.app') || '/api/google/hook',
      body := jsonb_build_object('t', sc.g_token, 'sheet', sc.g_sheet, 'event', p_event, 'cols', st.form -> 'sheet_cols',
        'o', public._order_json(o)),
      headers := '{"Content-Type":"application/json"}'::jsonb);
  end if;
  bot := public._cfg('tg_bot');
  if sc.tg_token is null and bot is not null and sc.tg_chat is not null and (p_event <> 'update' or sc.tg_status) then
    update public.store_secrets set tg_token = bot where store_id = o.store_id;
    begin perform public.send_order_hooks(p_order, p_meta, p_event); exception when others then null; end;
    update public.store_secrets set tg_token = null where store_id = o.store_id;
  else
    perform public.send_order_hooks(p_order, p_meta, p_event);
  end if;
  if p_event = 'new' then begin perform public.send_snap(p_order, p_meta); exception when others then null; end; end if;
end $$;
revoke all on function public.send_order_hooks2(uuid, jsonb, text) from public, anon, authenticated;

-- variant options can add to the price: products.variants[i].opts[value].price
create or replace function public.order_variant_price() returns trigger language plpgsql security definer set search_path = public as $$
declare vj jsonb; part text; nm text; val text; extra integer := 0;
begin
  if new.variant is null or new.offer_label is not null then return new; end if;
  select variants into vj from public.products where id = new.product_id;
  if vj is null or jsonb_typeof(vj) <> 'array' then return new; end if;
  for part in select regexp_split_to_table(new.variant, ' / ') loop
    nm := split_part(part, ': ', 1); val := substr(part, length(nm) + 3);
    select extra + coalesce((e -> 'opts' -> val ->> 'price')::integer, 0) into extra
      from jsonb_array_elements(vj) e where e ->> 'name' = nm limit 1;
  end loop;
  if coalesce(extra, 0) <> 0 then
    new.unit_price := greatest(0, new.unit_price + extra);
    new.total := greatest(0, new.total + extra * new.qty);
  end if;
  return new;
exception when others then return new;
end $$;
drop trigger if exists order_variant_price on public.orders;
create trigger order_variant_price before insert on public.orders for each row execute function public.order_variant_price();

-- delivery companies keys (ZR Express, Ecotrack)
alter table public.store_secrets add column if not exists carriers jsonb not null default '{}'::jsonb;

-- ===== update-13 =====
-- update-13: cart, finance (expenses), team, store pages, custom domain, reviews, variant stock

-- ===== Cart: one checkout, several products =====
create or replace function public.place_cart(
  p_items jsonb, p_name text, p_phone text, p_wilaya integer, p_commune text, p_address text,
  p_delivery_type text, p_note text, p_coupon text, p_phone2 text, p_source text, p_meta jsonb
) returns uuid language plpgsql security definer set search_path = public as $$
declare first uuid; o public.orders; it jsonb; pr public.products; q integer; i integer := 0; ids uuid[] := '{}';
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 20 then
    raise exception 'السلة فارغة'; end if;
  it := p_items -> 0;
  first := public.place_order_v3((it->>'product')::uuid, coalesce((it->>'qty')::integer,1), p_name, p_phone, p_wilaya,
    p_commune, p_address, p_delivery_type, p_note, nullif(it->>'variant',''), null, p_coupon, p_phone2, p_source);
  select * into o from public.orders where id = first;
  for it in select * from jsonb_array_elements(p_items) loop
    i := i + 1;
    continue when i = 1;
    select * into pr from public.products where id = (it->>'product')::uuid and active and store_id = o.store_id;
    if not found then raise exception 'المنتج غير متوفر'; end if;
    q := coalesce((it->>'qty')::integer, 1);
    if q < 1 or q > 50 then raise exception 'الكمية غير صحيحة'; end if;
    if pr.stock is not null and pr.stock < q then raise exception 'الكمية المطلوبة غير متوفرة في المخزون'; end if;
    if jsonb_array_length(coalesce(pr.variants,'[]')) > 0 and coalesce(it->>'variant','') = '' then raise exception 'اختر المقاس/اللون'; end if;
    insert into public.orders (store_id, product_id, product_name, unit_price, qty, delivery_type, delivery_fee, total,
      customer_name, phone, wilaya, commune, address, note, variant, phone2, source)
    values (o.store_id, pr.id, pr.name, pr.price, q, o.delivery_type, 0, pr.price * q,
      o.customer_name, o.phone, o.wilaya, o.commune, o.address, coalesce(o.note,'') || ' [سلة]', left(it->>'variant',200), o.phone2, o.source);
    if pr.stock is not null then update public.products set stock = stock - q where id = pr.id; end if;
  end loop;
  begin perform public.send_order_hooks2(first, coalesce(p_meta,'{}'::jsonb), 'new');
  exception when others then raise warning 'hooks failed: %', sqlerrm; end;
  return first;
end $$;
grant execute on function public.place_cart(jsonb,text,text,integer,text,text,text,text,text,text,text,jsonb) to anon, authenticated;

-- ===== Variant stock: decrement value stock on every new order =====
create or replace function public.order_variant_stock() returns trigger language plpgsql security definer set search_path = public as $$
declare vs jsonb; part text; nm text; val text; vi integer;
begin
  if new.variant is null or new.variant = '' then return null; end if;
  select variants into vs from public.products where id = new.product_id;
  if vs is null then return null; end if;
  foreach part in array string_to_array(new.variant, ' / ') loop
    nm := trim(split_part(part, ':', 1)); val := trim(substr(part, position(':' in part) + 1));
    for vi in 0 .. jsonb_array_length(vs) - 1 loop
      if vs->vi->>'name' = nm then
        if (vs->vi->'opts'->val->>'stock') ~ '^[0-9]+$' then
          vs := jsonb_set(vs, array[vi::text,'opts',val,'stock'], to_jsonb(greatest(0, (vs->vi->'opts'->val->>'stock')::int - new.qty)));
        end if;
      end if;
    end loop;
  end loop;
  update public.products set variants = vs where id = new.product_id;
  return null;
end $$;
drop trigger if exists order_variant_stock on public.orders;
create trigger order_variant_stock after insert on public.orders for each row execute function public.order_variant_stock();

-- ===== Finance: expenses =====
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade default public.my_store_id(),
  day date not null default current_date, kind text not null default 'ads', amount integer not null check (amount >= 0),
  note text, created_at timestamptz default now());
alter table public.expenses enable row level security;
drop policy if exists expenses_owner on public.expenses;
create policy expenses_owner on public.expenses for all to authenticated using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());
grant select, insert, update, delete on public.expenses to authenticated;
alter table public.products add column if not exists cost_price integer;

-- ===== Team: staff accounts by email =====
create table if not exists public.staff (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade default public.my_store_id(),
  email text not null, role text not null default 'agent', created_at timestamptz default now(),
  unique (store_id, email));
alter table public.staff enable row level security;
drop policy if exists staff_owner on public.staff;
create policy staff_owner on public.staff for all to authenticated
  using (store_id in (select id from public.stores where owner_id = auth.uid()))
  with check (store_id in (select id from public.stores where owner_id = auth.uid()));
grant select, insert, update, delete on public.staff to authenticated;
create or replace function public.my_store_id() returns uuid language sql stable security definer set search_path = public as $$
  select coalesce(
    (select id from public.stores where owner_id = auth.uid() limit 1),
    (select s.store_id from public.staff s where lower(s.email) = lower(auth.jwt()->>'email') limit 1));
$$;
create or replace function public.my_role() returns text language sql stable security definer set search_path = public as $$
  select case when exists (select 1 from public.stores where owner_id = auth.uid()) then 'owner'
    else (select s.role from public.staff s where lower(s.email) = lower(auth.jwt()->>'email') limit 1) end;
$$;
grant execute on function public.my_role() to authenticated;
-- staff can read their store
drop policy if exists stores_staff_read on public.stores;
create policy stores_staff_read on public.stores for select to authenticated using (id = public.my_store_id());

-- ===== Store pages + custom domain + SEO =====
alter table public.stores add column if not exists pages jsonb not null default '{}'::jsonb;
alter table public.stores add column if not exists domain text;
create unique index if not exists stores_domain_key on public.stores (lower(domain)) where domain is not null;
create or replace function public.store_by_domain(p_host text) returns text language sql stable security definer set search_path = public as $$
  select slug from public.stores where lower(domain) = lower(regexp_replace(p_host, '^www\.', '')) limit 1;
$$;
grant execute on function public.store_by_domain(text) to anon, authenticated;

-- ===== Customer reviews with photos =====
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid references public.products(id) on delete cascade,
  name text not null, wilaya text, stars integer not null default 5 check (stars between 1 and 5),
  text text, photo text, approved boolean not null default false, created_at timestamptz default now());
alter table public.reviews enable row level security;
drop policy if exists reviews_owner on public.reviews;
create policy reviews_owner on public.reviews for all to authenticated using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());
drop policy if exists reviews_public on public.reviews;
create policy reviews_public on public.reviews for select to anon, authenticated using (approved);
grant select on public.reviews to anon; grant select, insert, update, delete on public.reviews to authenticated;
create or replace function public.submit_review(p_product uuid, p_name text, p_wilaya text, p_stars integer, p_text text, p_photo text)
returns uuid language plpgsql security definer set search_path = public as $$
declare pr public.products; rid uuid;
begin
  select * into pr from public.products where id = p_product and active;
  if not found then raise exception 'المنتج غير متوفر'; end if;
  if char_length(trim(coalesce(p_name,''))) < 2 then raise exception 'الاسم مطلوب'; end if;
  if (select count(*) from public.reviews where product_id = p_product and created_at > now() - interval '1 hour') > 20 then
    raise exception 'حاول لاحقا'; end if;
  insert into public.reviews (store_id, product_id, name, wilaya, stars, text, photo)
  values (pr.store_id, pr.id, left(trim(p_name),60), left(p_wilaya,40), least(5, greatest(1, coalesce(p_stars,5))),
    left(p_text,1000), case when p_photo like 'https://%' then left(p_photo,500) end) returning id into rid;
  return rid;
end $$;
grant execute on function public.submit_review(uuid,text,text,integer,text,text) to anon, authenticated;
insert into storage.buckets (id, name, public) values ('reviews','reviews',true) on conflict (id) do nothing;
drop policy if exists reviews_upload on storage.objects;
create policy reviews_upload on storage.objects for insert to anon, authenticated with check (bucket_id = 'reviews');
drop policy if exists reviews_read on storage.objects;
create policy reviews_read on storage.objects for select to anon, authenticated using (bucket_id = 'reviews');

notify pgrst, 'reload schema';

-- ===== update-14 =====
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

-- ===== update-15 =====
-- update-15: call center (callbacks, cancel reasons), COD collection
alter table public.orders add column if not exists callback_at timestamptz;
alter table public.orders add column if not exists cancel_reason text;
alter table public.orders add column if not exists cod_paid boolean not null default false;
alter table public.orders add column if not exists cod_paid_at timestamptz;
alter table public.orders add column if not exists risk integer;

create table if not exists public.cod_payments (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade default public.my_store_id(),
  carrier text not null, amount integer not null check (amount >= 0), fees integer not null default 0,
  orders integer not null default 0, day date not null default current_date, note text, created_at timestamptz default now());
alter table public.cod_payments enable row level security;
drop policy if exists cod_payments_owner on public.cod_payments;
create policy cod_payments_owner on public.cod_payments for all to authenticated using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());
grant select, insert, update, delete on public.cod_payments to authenticated;
create index if not exists orders_cod_idx on public.orders(store_id, status, cod_paid);

notify pgrst, 'reload schema';


-- update-16: allow the store owner/staff to create orders by hand from the dashboard
drop policy if exists orders_insert on public.orders;
create policy orders_insert on public.orders for insert to authenticated
  with check (store_id = public.my_store_id());

-- orders typed by the merchant (signed in) skip the customer IP limits
create or replace function public.order_before_insert() returns trigger language plpgsql security definer set search_path = public as $$
declare h json; th jsonb; who text; manual boolean := auth.uid() is not null;
begin
  begin h := current_setting('request.headers', true)::json; exception when others then h := null; end;
  if h is not null and not manual then new.ip := left(trim(split_part(coalesce(h->>'x-forwarded-for', h->>'x-real-ip', ''), ',', 1)), 60); end if;
  if not manual and new.ip is not null and new.ip <> '' and exists (select 1 from public.blocked_ips where store_id = new.store_id and ip = new.ip) then
    raise exception 'تعذر إرسال الطلب، تواصل مع المتجر'; end if;
  select theme into th from public.stores where id = new.store_id;
  if not manual and coalesce(th->>'ip_limit','') ~ '^[0-9]+$' and (th->>'ip_limit')::int > 0 and new.ip is not null and new.ip <> '' and new.upsell_of is null and coalesce(new.note,'') not like '%[سلة]%'
     and (select count(*) from public.orders where store_id = new.store_id and ip = new.ip and created_at > now() - interval '24 hours') >= (th->>'ip_limit')::int then
    raise exception 'تم استلام طلبك من قبل، سنتصل بك قريبا'; end if;
  if new.assigned_to is null and coalesce(th->>'auto_assign','false') = 'true' then
    select s.email into who from public.staff s where s.store_id = new.store_id
      order by (select count(*) from public.orders x where x.store_id = new.store_id and x.assigned_to = s.email and x.created_at > now() - interval '24 hours'), s.created_at limit 1;
    new.assigned_to := who;
  end if;
  return new;
end $$;


-- update-17: full history for every order (status changes, calls, shipping, edits) with date, time and who did it
alter table public.orders add column if not exists history jsonb not null default '[]'::jsonb;

create or replace function public.order_history() returns trigger language plpgsql security definer set search_path = public as $$
declare who text := coalesce(auth.jwt()->>'email', case when auth.uid() is null then 'system' else 'user' end);
        ev jsonb := '[]'::jsonb;
begin
  if tg_op = 'INSERT' then
    new.history := jsonb_build_array(jsonb_build_object('t', 'created', 's', new.status, 'at', now(), 'by', case when auth.uid() is null then 'customer' else who end));
    return new;
  end if;
  if new.status is distinct from old.status then
    ev := ev || jsonb_build_object('t', 'status', 's', new.status, 'from', old.status, 'at', now(), 'by', who, 'note', case when new.status = 'cancelled' then new.cancel_reason end);
  end if;
  if coalesce(new.attempts, 0) > coalesce(old.attempts, 0) then
    ev := ev || jsonb_build_object('t', 'call', 'n', new.attempts, 'at', now(), 'by', who);
  end if;
  if new.tracking is distinct from old.tracking and new.tracking is not null then
    ev := ev || jsonb_build_object('t', 'ship', 'carrier', new.carrier, 'tracking', new.tracking, 'at', now(), 'by', who);
  end if;
  if new.callback_at is distinct from old.callback_at and new.callback_at is not null then
    ev := ev || jsonb_build_object('t', 'callback', 'when', new.callback_at, 'at', now(), 'by', who);
  end if;
  if (new.customer_name, new.phone, new.phone2, new.wilaya, new.commune, new.address, new.delivery_type, new.product_name, new.variant, new.qty, new.total)
     is distinct from (old.customer_name, old.phone, old.phone2, old.wilaya, old.commune, old.address, old.delivery_type, old.product_name, old.variant, old.qty, old.total) then
    ev := ev || jsonb_build_object('t', 'edit', 'at', now(), 'by', who);
  end if;
  if new.staff_note is distinct from old.staff_note and coalesce(new.staff_note, '') <> '' then
    ev := ev || jsonb_build_object('t', 'note', 'note', left(new.staff_note, 200), 'at', now(), 'by', who);
  end if;
  if new.cod_paid is distinct from old.cod_paid and new.cod_paid then
    ev := ev || jsonb_build_object('t', 'paid', 'at', now(), 'by', who);
  end if;
  if jsonb_array_length(ev) > 0 then new.history := coalesce(old.history, '[]'::jsonb) || ev; end if;
  return new;
end $$;
drop trigger if exists order_history on public.orders;
create trigger order_history before insert or update on public.orders for each row execute function public.order_history();

-- older orders: start their history from what we know
update public.orders set history = jsonb_build_array(jsonb_build_object('t', 'created', 's', 'pending', 'at', created_at, 'by', 'customer'))
  || case when status <> 'pending' then jsonb_build_array(jsonb_build_object('t', 'status', 's', status, 'at', coalesce(updated_at, created_at), 'by', 'old')) else '[]'::jsonb end
where history = '[]'::jsonb;
