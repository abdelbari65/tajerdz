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
