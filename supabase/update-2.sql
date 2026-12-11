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
