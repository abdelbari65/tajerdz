-- TajerDZ update 4: Google Sheets, Telegram, Facebook Conversions API, TikTok Events API
-- Requests are sent from inside the database with pg_net, so the tokens never reach the browser.
create extension if not exists pg_net;
create extension if not exists pgcrypto with schema extensions;

alter table public.store_secrets add column if not exists sheets_url text;
alter table public.store_secrets add column if not exists tg_token text;
alter table public.store_secrets add column if not exists tg_chat text;
alter table public.store_secrets add column if not exists fb_capi_token text;
alter table public.store_secrets add column if not exists fb_test_code text;
alter table public.store_secrets add column if not exists tt_token text;
alter table public.store_secrets add column if not exists tt_test_code text;
alter table public.store_secrets add column if not exists tg_status boolean not null default false;

create or replace function public._sha(t text) returns text language sql immutable as $$
  select encode(extensions.digest(lower(trim(t)), 'sha256'), 'hex') $$;

create or replace function public._order_json(o public.orders) returns jsonb language plpgsql stable set search_path = public as $$
begin
  return jsonb_build_object('id', o.id, 'date', to_char(o.created_at at time zone 'Africa/Algiers', 'YYYY-MM-DD HH24:MI'),
    'name', o.customer_name, 'phone', o.phone, 'phone2', o.phone2, 'wilaya', o.wilaya, 'commune', o.commune,
    'address', o.address, 'delivery', case when o.delivery_type = 'home' then 'منزل' else 'مكتب' end,
    'product', o.product_name, 'variant', o.variant, 'offer', o.offer_label, 'qty', o.qty, 'price', o.unit_price,
    'delivery_fee', o.delivery_fee, 'discount', o.discount, 'total', o.total, 'status', o.status, 'note', o.note,
    'source', o.source, 'tracking', o.tracking);
end $$;

create or replace function public.send_order_hooks(p_order uuid, p_meta jsonb default '{}'::jsonb, p_event text default 'new')
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders; st public.stores; sc public.store_secrets; hdr json; ip text; ua text; ts bigint; url text; ph text;
begin
  select * into o from public.orders where id = p_order; if not found then return; end if;
  select * into st from public.stores where id = o.store_id;
  select * into sc from public.store_secrets where store_id = o.store_id; if not found then return; end if;
  begin hdr := nullif(current_setting('request.headers', true), '')::json; exception when others then hdr := null; end;
  ip := trim(split_part(coalesce(hdr ->> 'x-forwarded-for', hdr ->> 'cf-connecting-ip', ''), ',', 1));
  ua := coalesce(p_meta ->> 'ua', hdr ->> 'user-agent');
  ts := extract(epoch from o.created_at)::bigint;
  url := coalesce(p_meta ->> 'url', 'https://tajerdz.vercel.app/s/' || st.slug);
  ph := '213' || substr(o.phone, 2);

  if sc.sheets_url ~ '^https://script\.google\.com/' then
    perform net.http_post(url := sc.sheets_url, body := public._order_json(o) || jsonb_build_object('event', p_event),
      headers := '{"Content-Type":"application/json"}'::jsonb);
  end if;

  if sc.tg_token ~ '^[0-9]+:[A-Za-z0-9_-]+$' and sc.tg_chat is not null and (p_event <> 'update' or sc.tg_status) then
    perform net.http_post(url := 'https://api.telegram.org/bot' || sc.tg_token || '/sendMessage',
      body := jsonb_build_object('chat_id', sc.tg_chat, 'parse_mode', 'HTML', 'text',
        case when p_event <> 'update' then
          case when p_event = 'test' then '🧪 تجربة — ' else '' end || '🛒 <b>طلبية جديدة</b> — ' || st.name || E'\n\n' ||
          '👤 ' || o.customer_name || E'\n📞 ' || o.phone || coalesce(' / ' || o.phone2, '') || E'\n' ||
          '📍 ' || o.wilaya || ' — ' || o.commune || coalesce('، ' || o.address, '') || ' (' || case when o.delivery_type = 'home' then 'منزل' else 'مكتب' end || ')' || E'\n' ||
          '📦 ' || o.product_name || coalesce(' — ' || o.variant, '') || ' ×' || o.qty || coalesce(E'\n🎁 ' || o.offer_label, '') || E'\n' ||
          '💰 <b>' || o.total || ' دج</b>' || case when o.discount > 0 then ' (تخفيض ' || o.discount || ')' else '' end ||
          coalesce(E'\n📝 ' || o.note, '') || coalesce(E'\n🔗 ' || o.source, '')
        else '🔄 ' || o.customer_name || ' (' || o.phone || ') ← <b>' || o.status || '</b>' end),
      headers := '{"Content-Type":"application/json"}'::jsonb);
  end if;

  if p_event <> 'new' then return; end if;

  if sc.fb_capi_token is not null and st.fb_pixel ~ '^\d{5,20}$' then
    perform net.http_post(
      url := 'https://graph.facebook.com/v21.0/' || st.fb_pixel || '/events?access_token=' || sc.fb_capi_token,
      body := jsonb_strip_nulls(jsonb_build_object('test_event_code', nullif(trim(sc.fb_test_code), ''), 'data', jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
        'event_name', 'Purchase', 'event_time', ts, 'event_id', o.id::text, 'action_source', 'website', 'event_source_url', url,
        'user_data', jsonb_strip_nulls(jsonb_build_object(
          'ph', jsonb_build_array(public._sha(ph)),
          'fn', jsonb_build_array(public._sha(split_part(o.customer_name, ' ', 1))),
          'ln', case when position(' ' in trim(o.customer_name)) > 0 then jsonb_build_array(public._sha(substr(trim(o.customer_name), position(' ' in trim(o.customer_name)) + 1))) end,
          'ct', jsonb_build_array(public._sha(o.commune)), 'country', jsonb_build_array(public._sha('dz')),
          'external_id', jsonb_build_array(public._sha(o.phone)),
          'client_ip_address', nullif(ip, ''), 'client_user_agent', ua,
          'fbp', p_meta ->> 'fbp', 'fbc', p_meta ->> 'fbc')),
        'custom_data', jsonb_build_object('currency', 'DZD', 'value', o.total, 'content_type', 'product',
          'content_ids', jsonb_build_array(o.product_id::text), 'content_name', o.product_name, 'num_items', o.qty)))))),
      headers := '{"Content-Type":"application/json"}'::jsonb);
  end if;

  if sc.tt_token is not null and st.tiktok_pixel ~ '^[A-Za-z0-9]{5,30}$' then
    perform net.http_post(url := 'https://business-api.tiktok.com/open_api/v1.3/event/track/',
      body := jsonb_strip_nulls(jsonb_build_object('event_source', 'web', 'event_source_id', st.tiktok_pixel,
        'test_event_code', nullif(trim(sc.tt_test_code), ''),
        'data', jsonb_build_array(jsonb_build_object('event', 'PlaceAnOrder', 'event_time', ts, 'event_id', o.id::text,
          'user', jsonb_strip_nulls(jsonb_build_object('phone', public._sha('+' || ph), 'external_id', public._sha(o.phone),
            'ttclid', p_meta ->> 'ttclid', 'ttp', p_meta ->> 'ttp', 'ip', nullif(ip, ''), 'user_agent', ua)),
          'page', jsonb_build_object('url', url),
          'properties', jsonb_build_object('currency', 'DZD', 'value', o.total, 'content_type', 'product',
            'contents', jsonb_build_array(jsonb_build_object('content_id', o.product_id::text, 'content_name', o.product_name, 'quantity', o.qty, 'price', o.unit_price))))))),
      headers := jsonb_build_object('Content-Type', 'application/json', 'Access-Token', sc.tt_token));
  end if;
end $$;
revoke all on function public.send_order_hooks(uuid, jsonb, text) from public, anon, authenticated;

create or replace function public.place_order_v4(
  p_product uuid, p_qty integer, p_name text, p_phone text, p_wilaya integer, p_commune text, p_address text,
  p_delivery_type text, p_note text, p_variant text, p_offer integer, p_coupon text, p_phone2 text, p_source text, p_meta jsonb
) returns uuid language plpgsql security definer set search_path = public as $$
declare oid uuid;
begin
  oid := public.place_order_v3(p_product, p_qty, p_name, p_phone, p_wilaya, p_commune, p_address, p_delivery_type,
    p_note, p_variant, p_offer, p_coupon, p_phone2, p_source);
  begin perform public.send_order_hooks(oid, coalesce(p_meta, '{}'::jsonb), 'new');
  exception when others then raise warning 'hooks failed: %', sqlerrm; end;
  return oid;
end $$;
grant execute on function public.place_order_v4(uuid,integer,text,text,integer,text,text,text,text,text,integer,text,text,text,jsonb) to anon, authenticated;

create or replace function public.order_status_hook() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status or new.tracking is distinct from old.tracking then
    begin perform public.send_order_hooks(new.id, '{}'::jsonb, 'update');
    exception when others then raise warning 'hooks failed: %', sqlerrm; end;
  end if;
  return null;
end $$;
drop trigger if exists order_status_hook on public.orders;
create trigger order_status_hook after update on public.orders for each row execute function public.order_status_hook();

-- owner test button
create or replace function public.test_hooks() returns text language plpgsql security definer set search_path = public as $$
declare oid uuid;
begin
  select id into oid from public.orders where store_id = public.my_store_id() order by created_at desc limit 1;
  if oid is null then return 'ما كاين حتى طلبية للتجربة'; end if;
  perform public.send_order_hooks(oid, '{}'::jsonb, 'test');
  return 'ok';
exception when others then return sqlerrm;
end $$;
grant execute on function public.test_hooks() to authenticated;

notify pgrst, 'reload schema';
