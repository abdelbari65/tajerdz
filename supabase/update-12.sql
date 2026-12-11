-- update-12: Snapchat pixel + Conversions API (and later batches)
alter table public.stores add column if not exists snap_pixel text;
alter table public.store_secrets add column if not exists snap_token text;

create or replace function public.send_snap(p_order uuid, p_meta jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare o public.orders; st public.stores; sc public.store_secrets; hdr json; ip text; ph text;
begin
  select * into o from public.orders where id = p_order; if not found then return; end if;
  select * into st from public.stores where id = o.store_id;
  select * into sc from public.store_secrets where store_id = o.store_id;
  if sc.snap_token is null or coalesce(st.snap_pixel, '') !~ '^[A-Za-z0-9-]{8,60}$' then return; end if;
  begin hdr := nullif(current_setting('request.headers', true), '')::json; exception when others then hdr := null; end;
  ip := trim(split_part(coalesce(hdr ->> 'x-forwarded-for', hdr ->> 'cf-connecting-ip', ''), ',', 1));
  ph := '213' || substr(regexp_replace(o.phone, '\D', '', 'g'), 2);
  perform net.http_post(
    url := 'https://tr.snapchat.com/v3/' || st.snap_pixel || '/events?access_token=' || sc.snap_token,
    body := jsonb_build_object('data', jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'event_name', 'PURCHASE', 'action_source', 'WEB', 'event_time', (extract(epoch from o.created_at) * 1000)::bigint, 'event_id', o.id::text,
      'event_source_url', coalesce(p_meta ->> 'url', 'https://tajerdz.vercel.app/s/' || st.slug),
      'user_data', jsonb_strip_nulls(jsonb_build_object('ph', jsonb_build_array(public._sha(ph)), 'external_id', jsonb_build_array(public._sha(o.phone)),
        'client_ip_address', nullif(ip, ''), 'client_user_agent', coalesce(p_meta ->> 'ua', hdr ->> 'user-agent'))),
      'custom_data', jsonb_build_object('currency', 'DZD', 'value', o.total, 'order_id', o.id::text, 'num_items', o.qty,
        'content_ids', jsonb_build_array(o.product_id::text)))))),
    headers := '{"Content-Type":"application/json"}'::jsonb);
end $$;
revoke all on function public.send_snap(uuid, jsonb) from public, anon, authenticated;

-- call Snapchat after the existing hooks (new orders only)
create or replace function public.send_order_hooks2(p_order uuid, p_meta jsonb default '{}'::jsonb, p_event text default 'new')
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders; st public.stores; sc public.store_secrets; bot text;
begin
  select * into o from public.orders where id = p_order; if not found then return; end if;
  select * into st from public.stores where id = o.store_id;
  select * into sc from public.store_secrets where store_id = o.store_id; if not found then return; end if;
  if sc.g_token is not null and sc.g_sheet is not null then
    perform net.http_post(url := coalesce(public._cfg('site_url'), 'https://tajerdz.vercel.app') || '/api/google/hook',
      body := jsonb_build_object('t', sc.g_token, 'sheet', sc.g_sheet, 'event', p_event, 'cols', st.form -> 'sheet_cols',
        'o', public._order_json(o)),
      headers := '{"Content-Type":"application/json"}'::jsonb);
  end if;
  bot := public._cfg('tg_bot');
  if sc.tg_token is null and bot is not null and sc.tg_chat is not null and (p_event <> 'update' or sc.tg_status) then
    update public.store_secrets set tg_token = bot where store_id = o.store_id;
    begin perform public.send_order_hooks(p_order, p_meta, p_event); exception when others then null; end;
    update public.store_secrets set tg_token = null where store_id = o.store_id;
  else
    perform public.send_order_hooks(p_order, p_meta, p_event);
  end if;
  if p_event = 'new' then begin perform public.send_snap(p_order, p_meta); exception when others then null; end; end if;
end $$;
revoke all on function public.send_order_hooks2(uuid, jsonb, text) from public, anon, authenticated;

-- variant options can add to the price: products.variants[i].opts[value].price
create or replace function public.order_variant_price() returns trigger language plpgsql security definer set search_path = public as $$
declare vj jsonb; part text; nm text; val text; extra integer := 0;
begin
  if new.variant is null or new.offer_label is not null then return new; end if;
  select variants into vj from public.products where id = new.product_id;
  if vj is null or jsonb_typeof(vj) <> 'array' then return new; end if;
  for part in select regexp_split_to_table(new.variant, ' / ') loop
    nm := split_part(part, ': ', 1); val := substr(part, length(nm) + 3);
    select extra + coalesce((e -> 'opts' -> val ->> 'price')::integer, 0) into extra
      from jsonb_array_elements(vj) e where e ->> 'name' = nm limit 1;
  end loop;
  if coalesce(extra, 0) <> 0 then
    new.unit_price := greatest(0, new.unit_price + extra);
    new.total := greatest(0, new.total + extra * new.qty);
  end if;
  return new;
exception when others then return new;
end $$;
drop trigger if exists order_variant_price on public.orders;
create trigger order_variant_price before insert on public.orders for each row execute function public.order_variant_price();

-- delivery companies keys (ZR Express, Ecotrack)
alter table public.store_secrets add column if not exists carriers jsonb not null default '{}'::jsonb;
