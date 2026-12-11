-- TajerDZ update 9: one-click Google Sheets (OAuth) + one-click Telegram (platform bot)
alter table public.store_secrets add column if not exists g_token text;   -- encrypted refresh token (only the server can read it)
alter table public.store_secrets add column if not exists g_sheet text;   -- spreadsheet id
alter table public.store_secrets add column if not exists g_email text;
alter table public.store_secrets add column if not exists tg_link text;   -- one-time link code
alter table public.store_secrets add column if not exists tg_link_at timestamptz;
alter table public.store_secrets add column if not exists tg_name text;
alter table public.store_secrets add column if not exists tg_daily boolean not null default false;

-- private platform settings (no grants: only security definer functions read them)
create table if not exists public.app_config (key text primary key, value text);
alter table public.app_config enable row level security;
revoke all on public.app_config from anon, authenticated;
insert into public.app_config(key, value) values ('site_url', 'https://tajerdz.vercel.app') on conflict do nothing;

create or replace function public._cfg(k text) returns text language sql stable security definer set search_path = public as
$$ select value from public.app_config where key = k $$;
revoke all on function public._cfg(text) from public, anon, authenticated;

create or replace function public.set_platform_bot(p_token text, p_name text, p_site text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  insert into public.app_config values ('tg_bot', p_token) on conflict (key) do update set value = excluded.value;
  insert into public.app_config values ('tg_bot_name', p_name) on conflict (key) do update set value = excluded.value;
  insert into public.app_config values ('site_url', p_site) on conflict (key) do update set value = excluded.value;
end $$;
grant execute on function public.set_platform_bot(text, text, text) to authenticated;

-- called by the bot webhook when the merchant presses Start
create or replace function public.tg_claim(p_code text, p_chat text, p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare sid uuid; nm text;
begin
  if length(coalesce(p_code, '')) < 12 then return null; end if;
  update public.store_secrets set tg_chat = p_chat, tg_token = null, tg_name = p_name, tg_link = null, tg_link_at = null
   where tg_link = p_code and tg_link_at > now() - interval '2 hours' returning store_id into sid;
  if sid is null then return null; end if;
  select name into nm from public.stores where id = sid; return nm;
end $$;
grant execute on function public.tg_claim(text, text, text) to anon, authenticated;

create or replace function public.tg_bot_name() returns text language sql stable security definer set search_path = public as
$$ select value from public.app_config where key = 'tg_bot_name' $$;
grant execute on function public.tg_bot_name() to authenticated;

-- wrap the existing hooks: Google Sheets (OAuth) + platform Telegram bot
create or replace function public.send_order_hooks2(p_order uuid, p_meta jsonb default '{}'::jsonb, p_event text default 'new')
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders; st public.stores; sc public.store_secrets; bot text;
begin
  select * into o from public.orders where id = p_order; if not found then return; end if;
  select * into st from public.stores where id = o.store_id;
  select * into sc from public.store_secrets where store_id = o.store_id; if not found then return; end if;
  if sc.g_token is not null and sc.g_sheet is not null then
    perform net.http_post(url := coalesce(public._cfg('site_url'), 'https://tajerdz.vercel.app') || '/api/google/hook',
      body := jsonb_build_object('t', sc.g_token, 'sheet', sc.g_sheet, 'event', p_event, 'o', public._order_json(o)),
      headers := '{"Content-Type":"application/json"}'::jsonb);
  end if;
  bot := public._cfg('tg_bot');
  if sc.tg_token is null and bot is not null and sc.tg_chat is not null and (p_event <> 'update' or sc.tg_status) then
    -- temporarily use the platform bot for the Telegram part of the original function
    update public.store_secrets set tg_token = bot where store_id = o.store_id;
    begin perform public.send_order_hooks(p_order, p_meta, p_event); exception when others then null; end;
    update public.store_secrets set tg_token = null where store_id = o.store_id;
  else
    perform public.send_order_hooks(p_order, p_meta, p_event);
  end if;
end $$;
revoke all on function public.send_order_hooks2(uuid, jsonb, text) from public, anon, authenticated;

create or replace function public.place_order_v4(
  p_product uuid, p_qty integer, p_name text, p_phone text, p_wilaya integer, p_commune text, p_address text,
  p_delivery_type text, p_note text, p_variant text, p_offer integer, p_coupon text, p_phone2 text, p_source text, p_meta jsonb
) returns uuid language plpgsql security definer set search_path = public as $$
declare oid uuid;
begin
  oid := public.place_order_v3(p_product, p_qty, p_name, p_phone, p_wilaya, p_commune, p_address, p_delivery_type,
    p_note, p_variant, p_offer, p_coupon, p_phone2, p_source);
  begin perform public.send_order_hooks2(oid, coalesce(p_meta, '{}'::jsonb), 'new');
  exception when others then raise warning 'hooks failed: %', sqlerrm; end;
  return oid;
end $$;

create or replace function public.order_status_hook() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status or new.tracking is distinct from old.tracking then
    begin perform public.send_order_hooks2(new.id, '{}'::jsonb, 'update');
    exception when others then raise warning 'hooks failed: %', sqlerrm; end;
  end if;
  return null;
end $$;

create or replace function public.test_hooks() returns text language plpgsql security definer set search_path = public as $$
declare oid uuid;
begin
  select id into oid from public.orders where store_id = public.my_store_id() order by created_at desc limit 1;
  if oid is null then return 'ما كاين حتى طلبية للتجربة — دير طلبية تجريبية من متجرك'; end if;
  perform public.send_order_hooks2(oid, '{}'::jsonb, 'test');
  return 'ok';
exception when others then return sqlerrm;
end $$;

-- upsell (update-8) now uses the new hooks too
do $$ begin
  if exists (select 1 from pg_proc where proname = 'add_upsell') then
    execute replace(pg_get_functiondef('public.add_upsell(uuid)'::regprocedure), 'send_order_hooks(nid', 'send_order_hooks2(nid');
  end if;
end $$;

notify pgrst, 'reload schema';
