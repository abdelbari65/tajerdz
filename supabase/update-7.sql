-- TajerDZ update 7: store designer (theme)
alter table public.stores add column if not exists theme jsonb not null default '{}'::jsonb;
notify pgrst, 'reload schema';
