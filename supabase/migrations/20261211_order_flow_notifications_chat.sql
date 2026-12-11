-- The order's real states, the notification record the database writes itself,
-- and the chat that hangs off an order.
--
-- Decisions behind this file, in his words:
--   * the customer can cancel before a courier takes the order, and not after;
--   * the courier marks delivered, then the customer confirms or rejects;
--   * the commission percentage stays a setting, never a constant here.

-- --- order states ---------------------------------------------------------
alter table public.orders add column if not exists cancelled_by uuid;
alter table public.orders add column if not exists cancelled_at timestamptz;
alter table public.orders add column if not exists cancel_reason text;
alter table public.orders add column if not exists courier_taken_at timestamptz;
alter table public.orders add column if not exists delivered_at timestamptz;
alter table public.orders add column if not exists confirmed_at timestamptz;
alter table public.orders add column if not exists disputed_at timestamptz;
alter table public.orders add column if not exists dispute_reason text;
alter table public.orders add column if not exists rejected_at timestamptz;
alter table public.orders add column if not exists reject_reason text;

-- The status constraint was rewritten, because the old one only allowed
-- placed/accepted/preparing/on_the_way/delivered/cancelled.
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check check (status in
  ('placed','accepted','preparing','on_the_way','awaiting_confirmation','confirmed',
   'delivered','disputed','cancelled','rejected'));
comment on column public.orders.status is
  'placed -> accepted/rejected (seller) -> on_the_way (courier) -> awaiting_confirmation (courier marks delivered) -> confirmed | disputed (customer). cancelled while placed/accepted.';

-- --- cancellation rule, enforced by the database --------------------------
-- Allowed only while nobody has taken the order as a courier, and only from
-- placed or accepted. After that the button is gone and so is the permission.
create or replace function public.orders_guard_cancel() returns trigger
language plpgsql as $$
begin
  if new.status = 'cancelled' and old.status is distinct from 'cancelled' then
    if old.courier_id is not null or old.status not in ('placed', 'accepted') then
      raise exception 'الطلب اتاخد من الطيار — الإلغاء مقفول بعد كده';
    end if;
    new.cancelled_at := coalesce(new.cancelled_at, now());
  end if;
  return new;
end;
$$;

drop trigger if exists orders_guard_cancel on public.orders;
create trigger orders_guard_cancel before update on public.orders
for each row execute function public.orders_guard_cancel();

-- --- notifications the database writes itself -----------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  order_id uuid references public.orders(id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_time on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
drop policy if exists notifications_read_own on public.notifications;
create policy notifications_read_own on public.notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists notifications_mark_own on public.notifications;
create policy notifications_mark_own on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.flash_order_notify() returns trigger
language plpgsql security definer as $$
declare
  seller uuid;
  label text;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  label := case new.status
    when 'placed' then 'طلب جديد'
    when 'accepted' then 'المحل قبل طلبك'
    when 'rejected' then 'المحل رفض الطلب'
    when 'on_the_way' then 'الطلب في الطريق'
    when 'awaiting_confirmation' then 'استلمت الطلب؟'
    when 'confirmed' then 'الطلب اتأكد'
    when 'disputed' then 'الطلب في مراجعة'
    when 'cancelled' then 'الطلب اتلغى'
    else new.status
  end;

  select owner_id into seller from public.providers where id = new.provider_id;

  -- the customer always hears about it
  insert into public.notifications (user_id, order_id, kind, title, body)
  values (new.customer_id, new.id, new.status, label, 'طلب رقم ' || left(new.id::text, 8));

  -- the seller hears about new orders and cancellations
  if seller is not null and new.status in ('placed', 'cancelled') then
    insert into public.notifications (user_id, order_id, kind, title, body)
    values (seller, new.id, new.status, label, 'طلب رقم ' || left(new.id::text, 8));
  end if;

  -- the courier hears about the customer's answer and the cancellation.
  -- courier_id points at a providers row (the driver), so the notification goes
  -- to the person who owns that provider, not to the provider id.
  if new.courier_id is not null and new.status in ('confirmed', 'disputed', 'cancelled') then
    select owner_id into courier_user from public.providers where id = new.courier_id;
    if courier_user is not null then
      insert into public.notifications (user_id, order_id, kind, title, body)
      values (courier_user, new.id, new.status, label, 'طلب رقم ' || left(new.id::text, 8));
    end if;
  end if;

  -- order_events is written by the existing orders_log_event trigger; adding a
  -- second row here duplicated every transition.
  return new;
end;
$$;

drop trigger if exists orders_notify on public.orders;
create trigger orders_notify after update of status on public.orders
for each row execute function public.flash_order_notify();

-- --- chat that belongs to an order ----------------------------------------
-- Text only. The two sides are strangers, so every message can be reported, and
-- the participants are tied to the order rather than to each other.
create table if not exists public.order_messages (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_role text not null check (sender_role in ('customer', 'seller', 'courier')),
  body text not null check (length(btrim(body)) between 1 and 1000),
  reported boolean not null default false,
  report_reason text,
  created_at timestamptz not null default now()
);
create index if not exists order_messages_order_time on public.order_messages (order_id, created_at);
alter table public.order_messages enable row level security;

drop policy if exists order_messages_read on public.order_messages;
create policy order_messages_read on public.order_messages for select to authenticated using (
  exists (
    select 1 from public.orders o
    where o.id = order_id
      and (o.customer_id = auth.uid() or o.courier_id = auth.uid()
           or o.provider_id in (select id from public.providers where owner_id = auth.uid()))
  )
);

drop policy if exists order_messages_write on public.order_messages;
create policy order_messages_write on public.order_messages for insert to authenticated with check (
  sender_id = auth.uid()
  and exists (
    select 1 from public.orders o
    where o.id = order_id
      and (o.customer_id = auth.uid() or o.courier_id = auth.uid()
           or o.provider_id in (select id from public.providers where owner_id = auth.uid()))
  )
);

drop policy if exists order_messages_report on public.order_messages;
create policy order_messages_report on public.order_messages for update to authenticated using (
  exists (
    select 1 from public.orders o
    where o.id = order_id
      and (o.customer_id = auth.uid() or o.courier_id = auth.uid()
           or o.provider_id in (select id from public.providers where owner_id = auth.uid()))
  )
) with check (reported = true);

-- --- favourites and saved addresses --------------------------------------
create table if not exists public.favourites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider_id uuid not null references public.providers(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, provider_id)
);
alter table public.favourites enable row level security;
drop policy if exists favourites_own on public.favourites;
create policy favourites_own on public.favourites for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'البيت',
  area_id uuid references public.areas(id) on delete set null,
  lat double precision,
  lng double precision,
  address_text text not null,
  notes text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.addresses enable row level security;
drop policy if exists addresses_own on public.addresses;
create policy addresses_own on public.addresses for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- --- item options --------------------------------------------------------
create table if not exists public.listing_options (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  name text not null,
  kind text not null default 'single' check (kind in ('single', 'multi')),
  required boolean not null default false,
  sort integer not null default 0
);
create table if not exists public.listing_option_values (
  id uuid primary key default gen_random_uuid(),
  option_id uuid not null references public.listing_options(id) on delete cascade,
  name text not null,
  price_delta numeric not null default 0,
  sort integer not null default 0
);
alter table public.listing_options enable row level security;
alter table public.listing_option_values enable row level security;
drop policy if exists listing_options_read on public.listing_options;
create policy listing_options_read on public.listing_options for select using (true);
drop policy if exists listing_options_write on public.listing_options;
create policy listing_options_write on public.listing_options for all to authenticated using (
  listing_id in (select l.id from public.listings l join public.providers p on p.id = l.provider_id where p.owner_id = auth.uid())
) with check (
  listing_id in (select l.id from public.listings l join public.providers p on p.id = l.provider_id where p.owner_id = auth.uid())
);
drop policy if exists listing_option_values_read on public.listing_option_values;
create policy listing_option_values_read on public.listing_option_values for select using (true);
drop policy if exists listing_option_values_write on public.listing_option_values;
create policy listing_option_values_write on public.listing_option_values for all to authenticated using (
  option_id in (
    select o.id from public.listing_options o
    join public.listings l on l.id = o.listing_id
    join public.providers p on p.id = l.provider_id
    where p.owner_id = auth.uid()
  )
) with check (
  option_id in (
    select o.id from public.listing_options o
    join public.listings l on l.id = o.listing_id
    join public.providers p on p.id = l.provider_id
    where p.owner_id = auth.uid()
  )
);

-- --- multiple photos per listing ----------------------------------------
alter table public.listings add column if not exists images text[] not null default '{}';
