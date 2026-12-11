-- The four numbers the product reads, editable from the panel so a change needs
-- no rebuild: commission, courier offer window, shop response window, retention.

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  label text,
  unit text,
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;

drop policy if exists app_settings_read on public.app_settings;
create policy app_settings_read on public.app_settings
  for select to authenticated using (true);

drop policy if exists app_settings_admin_write on public.app_settings;
create policy app_settings_admin_write on public.app_settings
  for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

grant select on public.app_settings to authenticated;

insert into public.app_settings (key, value, label, unit) values
  ('commission_percent', '10'::jsonb, 'نسبة العمولة', '%'),
  ('courier_offer_seconds', '60'::jsonb, 'مدة عرض الطلب على الطيار', 'ثانية'),
  ('shop_response_seconds', '180'::jsonb, 'مدة رد المحل على الطلب', 'ثانية'),
  ('retention_days', '365'::jsonb, 'مدة الاحتفاظ ببيانات الطلبات', 'يوم')
on conflict (key) do update set value = excluded.value, label = excluded.label, unit = excluded.unit;

create or replace function public.setting_int(p_key text, p_default integer)
returns integer language sql stable as $$
  select coalesce((select (value #>> '{}')::integer from public.app_settings where key = p_key), p_default);
$$;

create or replace function public.setting_text(p_key text, p_default text)
returns text language sql stable as $$
  select coalesce((select value #>> '{}' from public.app_settings where key = p_key), p_default);
$$;

-- commission, stamped on the order so an old order never moves when the setting does
alter table public.orders add column if not exists commission_percent numeric;
alter table public.orders add column if not exists commission_amount numeric;

create or replace function public.stamp_commission()
returns trigger language plpgsql as $$
declare
  pct numeric;
begin
  pct := public.setting_int('commission_percent', 10);
  new.commission_percent := pct;
  new.commission_amount := round(coalesce(new.total, 0) * pct / 100.0, 2);
  return new;
end;
$$;

drop trigger if exists orders_stamp_commission on public.orders;
create trigger orders_stamp_commission
  before insert or update of total on public.orders
  for each row execute function public.stamp_commission();

-- the offer window: each offer carries its own expiry
alter table public.courier_offers add column if not exists expires_at timestamptz;

-- driver_locations.driver_id is a providers row, so the join is on providers.id.
-- Joining it to providers.owner_id (a profile) matched nothing, which meant no
-- courier was ever offered an order.
create or replace function public.offer_order_to_nearest_couriers(target_order uuid, max_offers integer DEFAULT 3)
returns table(courier uuid, distance integer)
language plpgsql security definer as $$
declare
  shop_lat double precision;
  shop_lng double precision;
  candidate record;
  placed integer := 0;
  window_seconds integer;
begin
  window_seconds := public.setting_int('courier_offer_seconds', 60);

  select lat, lng into shop_lat, shop_lng from public.providers p
   where p.id = (select provider_id from public.orders where id = target_order);

  if shop_lat is null or shop_lng is null then
    insert into public.notifications (user_id, order_id, kind, title, body)
    select p.id, target_order, 'unassigned', 'المحل من غير إحداثيات',
           'مش عارفين مكان المحل — الطلب مش هيتوزع لحد ما يتحدد'
      from public.profiles p where p.role = 'admin'
       and not exists (select 1 from public.notifications n
                       where n.order_id = target_order and n.kind = 'unassigned');
    return;
  end if;

  for candidate in
    select d.id as courier_id, d.owner_id,
           round(6371000 * 2 * asin(sqrt(
             power(sin(radians(dl.lat - shop_lat) / 2), 2) +
             cos(radians(shop_lat)) * cos(radians(dl.lat)) *
             power(sin(radians(dl.lng - shop_lng) / 2), 2))))::int as metres
    from public.driver_locations dl
    join public.providers d on d.id = dl.driver_id
    where dl.is_online
      and d.type = 'driver'
      and d.status = 'approved'
      and d.verified_at is not null
      and not exists (
        select 1 from public.orders o
        where o.courier_id = d.id
          and o.status in ('picked_up','on_the_way','awaiting_confirmation','preparing')
      )
      and not exists (
        select 1 from public.courier_offers co
        where co.order_id = target_order and co.courier_id = d.id
      )
    order by metres asc
    limit max_offers
  loop
    insert into public.courier_offers (order_id, courier_id, distance_m, expires_at)
    values (target_order, candidate.courier_id, candidate.metres,
            now() + (window_seconds || ' seconds')::interval);

    if candidate.owner_id is not null then
      insert into public.notifications (user_id, order_id, kind, title, body)
      values (candidate.owner_id, target_order, 'offer', 'طلب جديد قريب منك',
              'المسافة حوالي ' || round(candidate.metres / 1000.0, 1) || ' كم — عندك ' || window_seconds || ' ثانية');
    end if;

    placed := placed + 1;
    courier := candidate.courier_id;
    distance := candidate.metres;
    return next;
  end loop;

  if placed = 0 then
    insert into public.notifications (user_id, order_id, kind, title, body)
    select p.id, target_order, 'unassigned', 'طلب من غير طيار',
           'مفيش طيار متاح للطلب ده — محتاج تدخل'
    from public.profiles p where p.role = 'admin'
      and not exists (select 1 from public.notifications n
                      where n.order_id = target_order and n.kind = 'unassigned');
  end if;

  return;
end;
$$;

create or replace function public.expire_courier_offers()
returns integer language plpgsql security definer as $$
declare
  row record;
  handled integer := 0;
begin
  for row in
    select co.id, co.order_id
      from public.courier_offers co
      join public.orders o on o.id = co.order_id
     where co.accepted is null
       and co.expires_at is not null
       and co.expires_at < now()
       and o.courier_id is null
       and o.status in ('placed','accepted')
  loop
    update public.courier_offers set note = coalesce(note, 'expired') where id = row.id;
    perform public.offer_order_to_nearest_couriers(row.order_id, 3);
    handled := handled + 1;
  end loop;
  return handled;
end;
$$;

-- the shop response window
create or replace function public.expire_unanswered_orders()
returns integer language plpgsql security definer as $$
declare
  row record;
  window_seconds integer;
  handled integer := 0;
begin
  window_seconds := public.setting_int('shop_response_seconds', 180);

  for row in
    select o.id, o.customer_id, o.provider_id
      from public.orders o
     where o.status = 'placed'
       and o.created_at < now() - (window_seconds || ' seconds')::interval
  loop
    update public.orders
       set status = 'rejected',
           rejected_at = now(),
           reject_reason = 'المحل مردش في ' || round(window_seconds / 60.0, 1) || ' دقيقة'
     where id = row.id and status = 'placed';

    insert into public.order_events (order_id, status, note, actor)
    values (row.id, 'rejected', 'انتهت مدة رد المحل (' || window_seconds || ' ثانية)', 'system');

    handled := handled + 1;
  end loop;

  return handled;
end;
$$;

-- retention
create or replace function public.purge_old_orders()
returns integer language plpgsql security definer as $$
declare
  days integer;
  removed integer;
begin
  days := public.setting_int('retention_days', 365);
  with gone as (
    delete from public.orders
     where created_at < now() - (days || ' days')::interval
    returning id
  )
  select count(*) into removed from gone;
  return removed;
end;
$$;

grant execute on function public.expire_courier_offers() to authenticated;
grant execute on function public.expire_unanswered_orders() to authenticated;
grant execute on function public.purge_old_orders() to service_role;

-- A shop can refuse only before a courier has the order, and the customer reads
-- the reason.
create or replace function public.orders_guard_reject()
returns trigger language plpgsql as $$
begin
  if new.status = 'rejected' and old.status is distinct from 'rejected' then
    if old.status not in ('placed', 'accepted') then
      raise exception 'مينفعش المحل يرفض طلب في حالة %', old.status;
    end if;
    if old.courier_id is not null then
      raise exception 'الطلب معاه طيار — الرفض بعد كده مش من صلاحية المحل';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists orders_guard_reject on public.orders;
create trigger orders_guard_reject
  before update on public.orders
  for each row execute function public.orders_guard_reject();
