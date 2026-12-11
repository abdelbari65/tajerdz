-- TajerDZ update 10: custom Google Sheets columns (send the store's column settings with each order)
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
end $$;
revoke all on function public.send_order_hooks2(uuid, jsonb, text) from public, anon, authenticated;
notify pgrst, 'reload schema';
