-- A shop that is shut cannot take an order, and cannot accept one either.
--
-- The app already draws «مقفول», but a screen is not an authority: the same
-- tables are reachable from the panel, from a script, and from any client with
-- the publishable key. So the refusal lives in the database, and every client
-- inherits it. The message is the Arabic the app shows as-is.

create or replace function public.refuse_order_to_closed_shop()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  shut boolean;
begin
  select not p.is_open into shut from public.providers p where p.id = new.provider_id;
  if coalesce(shut, false) then
    raise exception 'المحل مقفول دلوقتي — مش بيستقبل طلبات'
      using errcode = 'P0001', hint = 'shop_closed';
  end if;
  return new;
end;
$$;

drop trigger if exists orders_refuse_closed_shop on public.orders;
create trigger orders_refuse_closed_shop
  before insert on public.orders
  for each row execute function public.refuse_order_to_closed_shop();

-- The other half: a shop that is shut must not accept the order it is holding
-- either. Only the move into «accepted» is guarded; everything else on the row
-- is left alone, so a shop can still be closed while an order is in flight.
create or replace function public.refuse_accept_on_closed_shop()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  shut boolean;
begin
  if new.status = 'accepted' and coalesce(old.status, '') <> 'accepted' then
    select not p.is_open into shut from public.providers p where p.id = new.provider_id;
    if coalesce(shut, false) then
      raise exception 'المحل مقفول دلوقتي — مش بيستقبل طلبات'
        using errcode = 'P0001', hint = 'shop_closed';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists orders_refuse_accept_closed on public.orders;
create trigger orders_refuse_accept_closed
  before update on public.orders
  for each row execute function public.refuse_accept_on_closed_shop();
