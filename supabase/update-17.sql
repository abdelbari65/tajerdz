-- update-17: full history for every order (status changes, calls, shipping, edits) with date, time and who did it
alter table public.orders add column if not exists history jsonb not null default '[]'::jsonb;

create or replace function public.order_history() returns trigger language plpgsql security definer set search_path = public as $$
declare who text := coalesce(auth.jwt()->>'email', case when auth.uid() is null then 'system' else 'user' end);
        ev jsonb := '[]'::jsonb;
begin
  if tg_op = 'INSERT' then
    new.history := jsonb_build_array(jsonb_build_object('t', 'created', 's', new.status, 'at', now(), 'by', case when auth.uid() is null then 'customer' else who end));
    return new;
  end if;
  if new.status is distinct from old.status then
    ev := ev || jsonb_build_object('t', 'status', 's', new.status, 'from', old.status, 'at', now(), 'by', who, 'note', case when new.status = 'cancelled' then new.cancel_reason end);
  end if;
  if coalesce(new.attempts, 0) > coalesce(old.attempts, 0) then
    ev := ev || jsonb_build_object('t', 'call', 'n', new.attempts, 'at', now(), 'by', who);
  end if;
  if new.tracking is distinct from old.tracking and new.tracking is not null then
    ev := ev || jsonb_build_object('t', 'ship', 'carrier', new.carrier, 'tracking', new.tracking, 'at', now(), 'by', who);
  end if;
  if new.callback_at is distinct from old.callback_at and new.callback_at is not null then
    ev := ev || jsonb_build_object('t', 'callback', 'when', new.callback_at, 'at', now(), 'by', who);
  end if;
  if (new.customer_name, new.phone, new.phone2, new.wilaya, new.commune, new.address, new.delivery_type, new.product_name, new.variant, new.qty, new.total)
     is distinct from (old.customer_name, old.phone, old.phone2, old.wilaya, old.commune, old.address, old.delivery_type, old.product_name, old.variant, old.qty, old.total) then
    ev := ev || jsonb_build_object('t', 'edit', 'at', now(), 'by', who);
  end if;
  if new.staff_note is distinct from old.staff_note and coalesce(new.staff_note, '') <> '' then
    ev := ev || jsonb_build_object('t', 'note', 'note', left(new.staff_note, 200), 'at', now(), 'by', who);
  end if;
  if new.cod_paid is distinct from old.cod_paid and new.cod_paid then
    ev := ev || jsonb_build_object('t', 'paid', 'at', now(), 'by', who);
  end if;
  if jsonb_array_length(ev) > 0 then new.history := coalesce(old.history, '[]'::jsonb) || ev; end if;
  return new;
end $$;
drop trigger if exists order_history on public.orders;
create trigger order_history before insert or update on public.orders for each row execute function public.order_history();

-- older orders: start their history from what we know
update public.orders set history = jsonb_build_array(jsonb_build_object('t', 'created', 's', 'pending', 'at', created_at, 'by', 'customer'))
  || case when status <> 'pending' then jsonb_build_array(jsonb_build_object('t', 'status', 's', status, 'at', coalesce(updated_at, created_at), 'by', 'old')) else '[]'::jsonb end
where history = '[]'::jsonb;
