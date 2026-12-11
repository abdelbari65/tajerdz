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
