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
