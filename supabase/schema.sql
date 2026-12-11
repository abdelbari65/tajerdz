-- TajerDZ — قاعدة البيانات
-- انسخ هاد الملف كامل وحطو فـ Supabase ← SQL Editor ← Run

create extension if not exists pgcrypto;

-- ========== الجداول ==========
create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,29}$'),
  phone text,
  description text,
  logo_url text,
  color text not null default '#0b6e4f',
  paid_until timestamptz not null default now() + interval '7 days',
  suspended boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text,
  price integer not null check (price >= 0),
  compare_price integer check (compare_price >= 0),
  image_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists products_store_idx on public.products(store_id);

create table if not exists public.delivery_fees (
  store_id uuid not null references public.stores(id) on delete cascade,
  wilaya smallint not null check (wilaya between 1 and 58),
  home_fee integer check (home_fee >= 0),
  desk_fee integer check (desk_fee >= 0),
  primary key (store_id, wilaya)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price integer not null,
  qty integer not null check (qty between 1 and 50),
  delivery_type text not null check (delivery_type in ('home','desk')),
  delivery_fee integer not null default 0,
  total integer not null,
  customer_name text not null,
  phone text not null,
  wilaya smallint not null check (wilaya between 1 and 58),
  commune text not null,
  address text,
  note text,
  status text not null default 'pending'
    check (status in ('pending','confirmed','shipped','delivered','returned','cancelled')),
  created_at timestamptz not null default now()
);
create index if not exists orders_store_idx on public.orders(store_id, created_at desc);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  months smallint not null default 1 check (months between 1 and 12),
  amount integer not null default 2000,
  reference text not null check (char_length(reference) between 3 and 200),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- ========== دوال مساعدة ==========
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.store_open(s public.stores) returns boolean
language sql stable as $$
  select not s.suspended and s.paid_until > now();
$$;

create or replace function public.my_store_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.stores where owner_id = auth.uid();
$$;

-- التاجر ما يقدرش يبدل الاشتراك ولا الإيقاف ديالو بوحدو
create or replace function public.protect_store() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() or current_user not in ('anon','authenticated') then return new; end if;
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid();
    new.paid_until := now() + interval '7 days';
    new.suspended := false;
  else
    new.owner_id := old.owner_id;
    new.paid_until := old.paid_until;
    new.suspended := old.suspended;
  end if;
  new.slug := lower(new.slug);
  return new;
end $$;
drop trigger if exists protect_store on public.stores;
create trigger protect_store before insert or update on public.stores
  for each row execute function public.protect_store();

create or replace function public.protect_payment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() or current_user not in ('anon','authenticated') then return new; end if;
  new.status := 'pending';
  new.reviewed_at := null;
  new.amount := 2000 * new.months;
  return new;
end $$;
drop trigger if exists protect_payment on public.payments;
create trigger protect_payment before insert on public.payments
  for each row execute function public.protect_payment();

-- ========== الطلب من عند الزبون ==========
create or replace function public.place_order(
  p_product uuid, p_qty integer, p_name text, p_phone text,
  p_wilaya integer, p_commune text, p_address text,
  p_delivery_type text, p_note text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  pr public.products; st public.stores; fee integer; oid uuid;
begin
  select * into pr from public.products where id = p_product and active;
  if not found then raise exception 'المنتج غير متوفر'; end if;
  select * into st from public.stores where id = pr.store_id;
  if not public.store_open(st) then raise exception 'المتجر مغلق حاليا'; end if;
  if p_qty is null or p_qty < 1 or p_qty > 50 then raise exception 'الكمية غير صحيحة'; end if;
  p_phone := regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g');
  if p_phone !~ '^0[5-7][0-9]{8}$' then raise exception 'رقم الهاتف غير صحيح'; end if;
  if char_length(trim(coalesce(p_name,''))) < 2 then raise exception 'الاسم مطلوب'; end if;
  if char_length(trim(coalesce(p_commune,''))) < 2 then raise exception 'البلدية مطلوبة'; end if;
  if p_wilaya is null or p_wilaya < 1 or p_wilaya > 58 then raise exception 'الولاية غير صحيحة'; end if;
  if p_delivery_type not in ('home','desk') then raise exception 'نوع التوصيل غير صحيح'; end if;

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

-- ========== الأدمين ==========
create or replace function public.review_payment(p_id uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare pay public.payments;
begin
  if not public.is_admin() then raise exception 'غير مسموح'; end if;
  select * into pay from public.payments where id = p_id for update;
  if not found or pay.status <> 'pending' then raise exception 'الدفعة غير موجودة أو تمت مراجعتها'; end if;
  update public.payments set status = case when p_approve then 'approved' else 'rejected' end,
    reviewed_at = now() where id = p_id;
  if p_approve then
    update public.stores set paid_until = greatest(paid_until, now()) + make_interval(days => 30 * pay.months)
      where id = pay.store_id;
  end if;
end $$;

-- ========== الحماية (RLS) ==========
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.delivery_fees enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.admins enable row level security;

drop policy if exists stores_read on public.stores;
create policy stores_read on public.stores for select
  using (public.store_open(stores) or owner_id = auth.uid() or public.is_admin());
drop policy if exists stores_insert on public.stores;
create policy stores_insert on public.stores for insert to authenticated
  with check (owner_id = auth.uid());
drop policy if exists stores_update on public.stores;
create policy stores_update on public.stores for update
  using (owner_id = auth.uid() or public.is_admin());

drop policy if exists products_read on public.products;
create policy products_read on public.products for select
  using ((active and exists (select 1 from public.stores s where s.id = store_id and public.store_open(s)))
         or store_id = public.my_store_id() or public.is_admin());
drop policy if exists products_write on public.products;
create policy products_write on public.products for all to authenticated
  using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());

drop policy if exists fees_read on public.delivery_fees;
create policy fees_read on public.delivery_fees for select using (true);
drop policy if exists fees_write on public.delivery_fees;
create policy fees_write on public.delivery_fees for all to authenticated
  using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());

drop policy if exists orders_read on public.orders;
create policy orders_read on public.orders for select
  using (store_id = public.my_store_id() or public.is_admin());
drop policy if exists orders_update on public.orders;
create policy orders_update on public.orders for update to authenticated
  using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());

drop policy if exists payments_read on public.payments;
create policy payments_read on public.payments for select
  using (store_id = public.my_store_id() or public.is_admin());
drop policy if exists payments_insert on public.payments;
create policy payments_insert on public.payments for insert to authenticated
  with check (store_id = public.my_store_id());

drop policy if exists admins_read on public.admins;
create policy admins_read on public.admins for select using (user_id = auth.uid());

-- الطلبيات كتدخل غير من place_order
revoke insert, delete on public.orders from anon, authenticated;
create or replace function public.protect_order() returns trigger
language plpgsql as $$
begin
  new.store_id := old.store_id; new.product_id := old.product_id;
  new.product_name := old.product_name; new.unit_price := old.unit_price;
  new.created_at := old.created_at;
  new.total := new.unit_price * new.qty + new.delivery_fee;
  return new;
end $$;
drop trigger if exists protect_order on public.orders;
create trigger protect_order before update on public.orders
  for each row execute function public.protect_order();
grant execute on function public.place_order(uuid,integer,text,text,integer,text,text,text,text) to anon, authenticated;

-- ========== تصاور المنتجات ==========
insert into storage.buckets (id, name, public) values ('products', 'products', true)
  on conflict (id) do nothing;
drop policy if exists "products_img_read" on storage.objects;
create policy "products_img_read" on storage.objects for select using (bucket_id = 'products');
drop policy if exists "products_img_upload" on storage.objects;
create policy "products_img_upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'products' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "products_img_delete" on storage.objects;
create policy "products_img_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'products' and (storage.foldername(name))[1] = auth.uid()::text);

-- ========== الصلاحيات (المشاريع الجديدة ديال Supabase ما كتعطيهاش أوتوماتيكيا) ==========
grant usage on schema public to anon, authenticated;
grant select on public.stores, public.products, public.delivery_fees to anon;
grant select, insert, update on public.stores to authenticated;
grant select, insert, update, delete on public.products, public.delivery_fees to authenticated;
grant select, update on public.orders to authenticated;
grant select, insert on public.payments to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.is_admin(), public.my_store_id(), public.store_open(public.stores) to anon, authenticated;
grant execute on function public.place_order(uuid,integer,text,text,integer,text,text,text,text) to anon, authenticated;
grant execute on function public.review_payment(uuid,boolean) to authenticated;
