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
create policy ab_owner on public.ab_events for select to authenticated using (store_id = public.my_store_id());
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
