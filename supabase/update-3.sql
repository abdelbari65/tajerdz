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
