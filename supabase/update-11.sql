-- update-11: customer order tracking (public, by phone)
create or replace function public.track_orders(p_slug text, p_phone text)
returns table(code text, created_at timestamptz, status text, product_name text, qty integer, total integer, carrier text, tracking text, wilaya integer)
language sql security definer set search_path = public stable as $$
  select upper(left(o.id::text, 8)), o.created_at, o.status::text, o.product_name, o.qty, o.total, o.carrier, o.tracking, o.wilaya::integer
  from public.orders o join public.stores s on s.id = o.store_id
  where s.slug = lower(p_slug)
    and length(regexp_replace(coalesce(p_phone,''), '\D', '', 'g')) >= 9
    and right(regexp_replace(o.phone, '\D', '', 'g'), 9) = right(regexp_replace(p_phone, '\D', '', 'g'), 9)
    and o.created_at > now() - interval '90 days'
  order by o.created_at desc limit 10;
$$;
grant execute on function public.track_orders(text, text) to anon, authenticated;
