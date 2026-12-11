-- TajerDZ — التحديث 1: البيكسل، الحماية من الطلبيات الوهمية، فورم الطلب، التصميم
-- انسخ هاد الملف كامل وحطو فـ Supabase ← SQL Editor ← Run (تقدر تعاودو بلا مشكل)

alter table public.stores add column if not exists fb_pixel text check (fb_pixel ~ '^[0-9]{5,20}$');
alter table public.stores add column if not exists tiktok_pixel text check (tiktok_pixel ~ '^[A-Za-z0-9]{5,30}$');
alter table public.stores add column if not exists whatsapp text;
alter table public.stores add column if not exists banner_url text;
alter table public.stores add column if not exists button_text text;
alter table public.stores add column if not exists require_address boolean not null default false;
alter table public.stores add column if not exists show_note boolean not null default true;
alter table public.stores add column if not exists max_orders_per_day smallint not null default 2 check (max_orders_per_day between 1 and 20);

alter table public.products add column if not exists images text[] not null default '{}';

create table if not exists public.blacklist (
  store_id uuid not null references public.stores(id) on delete cascade,
  phone text not null,
  reason text,
  created_at timestamptz not null default now(),
  primary key (store_id, phone)
);
alter table public.blacklist enable row level security;
drop policy if exists blacklist_owner on public.blacklist;
create policy blacklist_owner on public.blacklist for all to authenticated
  using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());
grant select, insert, update, delete on public.blacklist to authenticated;

create or replace function public.place_order(
  p_product uuid, p_qty integer, p_name text, p_phone text,
  p_wilaya integer, p_commune text, p_address text,
  p_delivery_type text, p_note text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  pr public.products; st public.stores; fee integer; oid uuid; recent integer;
begin
  select * into pr from public.products where id = p_product and active;
  if not found then raise exception 'المنتج غير متوفر'; end if;
  select * into st from public.stores where id = pr.store_id;
  if not public.store_open(st) then raise exception 'المتجر مغلق حاليا'; end if;
  if p_qty is null or p_qty < 1 or p_qty > 50 then raise exception 'الكمية غير صحيحة'; end if;
  p_phone := regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g');
  if p_phone ~ '^213[5-7][0-9]{8}$' then p_phone := '0' || substr(p_phone, 4); end if;
  if p_phone !~ '^0[5-7][0-9]{8}$' then raise exception 'رقم الهاتف غير صحيح'; end if;
  if char_length(trim(coalesce(p_name,''))) < 2 then raise exception 'الاسم مطلوب'; end if;
  if char_length(trim(coalesce(p_commune,''))) < 2 then raise exception 'البلدية مطلوبة'; end if;
  if p_wilaya is null or p_wilaya < 1 or p_wilaya > 58 then raise exception 'الولاية غير صحيحة'; end if;
  if p_delivery_type not in ('home','desk') then raise exception 'نوع التوصيل غير صحيح'; end if;
  if st.require_address and p_delivery_type = 'home' and char_length(trim(coalesce(p_address,''))) < 3 then
    raise exception 'العنوان مطلوب'; end if;

  -- الحماية من الطلبيات الوهمية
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
    delivery_fee, total, customer_name, phone, wilaya, commune, address, note)
  values (st.id, pr.id, pr.name, pr.price, p_qty, p_delivery_type, fee,
    pr.price * p_qty + fee, trim(p_name), p_phone, p_wilaya, trim(p_commune),
    nullif(trim(coalesce(p_address,'')),''), nullif(trim(coalesce(p_note,'')),''))
  returning id into oid;
  return oid;
end $$;
grant execute on function public.place_order(uuid,integer,text,text,integer,text,text,text,text) to anon, authenticated;

-- تاريخ الزبون (كم طلبية مرجوعة/ملغاة عندو فالمتجر)
create or replace function public.phone_history(p_phones text[])
returns table(phone text, total bigint, returned bigint, delivered bigint)
language sql stable security definer set search_path = public as $$
  select o.phone, count(*), count(*) filter (where o.status in ('returned','cancelled')),
         count(*) filter (where o.status = 'delivered')
  from public.orders o where o.store_id = public.my_store_id() and o.phone = any(p_phones)
  group by o.phone;
$$;
grant execute on function public.phone_history(text[]) to authenticated;

notify pgrst, 'reload schema';
