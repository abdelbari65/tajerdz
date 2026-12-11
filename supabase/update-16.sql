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
