-- Flash orders app — courier assignment, the order timeline, and the two ways a
-- seller can be on the platform.
--
-- Everything here is additive: the rides app reads none of these columns and
-- none of these tables, so it keeps working untouched.
--
-- Legal line that these tables keep: the platform is an intermediary. It never
-- holds the money of an order (payment stays 'cash' between the two sides), and
-- a plan is what a seller pays to be listed, not a cut of the customer's money.

begin;

-- ---------------------------------------------------------------------------
-- courier on an order
-- ---------------------------------------------------------------------------

alter table public.orders
  add column if not exists courier_id      uuid references public.providers (id) on delete set null,
  add column if not exists courier_taken_at timestamptz,
  add column if not exists delivered_at    timestamptz;

create index if not exists orders_courier_idx on public.orders (courier_id, status);
create index if not exists orders_open_idx on public.orders (status, created_at) where courier_id is null;

-- A courier is an approved 'driver' provider. This is the one question the
-- policies below ask, so it lives in one function.
create or replace function public.is_approved_courier()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.providers p
    where p.owner_id = auth.uid()
      and p.type = 'driver'
      and p.status = 'approved'
  );
$$;

-- ---------------------------------------------------------------------------
-- plans: commission per order, or a monthly subscription
-- ---------------------------------------------------------------------------

create table if not exists public.plans (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique check (code in ('commission', 'monthly')),
  name           text not null,
  price          numeric(10, 2) not null default 0 check (price >= 0),
  period         text not null default 'order' check (period in ('order', 'month')),
  commission_pct numeric(5, 2) not null default 0 check (commission_pct between 0 and 100),
  active         boolean not null default true,
  created_at     timestamptz not null default now()
);

alter table public.providers
  add column if not exists plan_id uuid references public.plans (id) on delete set null;

insert into public.plans (code, name, price, period, commission_pct)
values
  ('commission', 'عمولة على كل طلب', 0, 'order', 5),
  ('monthly',    'اشتراك شهري', 150, 'month', 0)
on conflict (code) do nothing;

-- ---------------------------------------------------------------------------
-- the timeline the customer watches
-- ---------------------------------------------------------------------------

create table if not exists public.order_events (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders (id) on delete cascade,
  status     text not null,
  note       text,
  actor      text not null default 'system' check (actor in ('system', 'customer', 'seller', 'courier', 'admin')),
  created_at timestamptz not null default now()
);

create index if not exists order_events_order_idx on public.order_events (order_id, created_at);

create or replace function public.log_order_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_events (order_id, status) values (new.id, new.status);
    return new;
  end if;

  if new.status is distinct from old.status then
    insert into public.order_events (order_id, status) values (new.id, new.status);
  end if;

  if new.courier_id is not null and old.courier_id is null then
    update public.orders set courier_taken_at = now() where id = new.id;
  end if;

  if new.status = 'delivered' and old.status is distinct from 'delivered' then
    update public.orders set delivered_at = now() where id = new.id;
  end if;

  return new;
end;
$$;

drop trigger if exists orders_log_event on public.orders;
create trigger orders_log_event
after insert or update on public.orders
for each row execute function public.log_order_event();

-- ---------------------------------------------------------------------------
-- row level security for the new tables and the courier's access
-- ---------------------------------------------------------------------------

alter table public.plans enable row level security;
alter table public.order_events enable row level security;

drop policy if exists plans_select_all on public.plans;
create policy plans_select_all on public.plans for select using (true);

drop policy if exists plans_admin_all on public.plans;
create policy plans_admin_all on public.plans for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists order_events_select on public.order_events;
create policy order_events_select on public.order_events for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_events.order_id
        and (
          o.customer_id = auth.uid()
          or public.is_admin()
          or exists (select 1 from public.providers p where p.id = o.provider_id and p.owner_id = auth.uid())
          or exists (select 1 from public.providers c where c.id = o.courier_id and c.owner_id = auth.uid())
        )
    )
  );

drop policy if exists order_events_insert on public.order_events;
create policy order_events_insert on public.order_events for insert
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_events.order_id
        and (
          o.customer_id = auth.uid()
          or public.is_admin()
          or exists (select 1 from public.providers p where p.id = o.provider_id and p.owner_id = auth.uid())
          or exists (select 1 from public.providers c where c.id = o.courier_id and c.owner_id = auth.uid())
        )
    )
  );

drop policy if exists order_events_admin_all on public.order_events;
create policy order_events_admin_all on public.order_events for all
  using (public.is_admin()) with check (public.is_admin());

-- A courier may see the board of unclaimed orders, may see the orders he took,
-- and may move only his own orders forward.
drop policy if exists orders_select_courier_board on public.orders;
create policy orders_select_courier_board on public.orders for select
  using (
    courier_id is null
    and status in ('placed', 'accepted', 'preparing')
    and public.is_approved_courier()
  );

drop policy if exists orders_select_courier_own on public.orders;
create policy orders_select_courier_own on public.orders for select
  using (courier_id in (select id from public.providers where owner_id = auth.uid()));

drop policy if exists orders_claim_courier on public.orders;
create policy orders_claim_courier on public.orders for update
  using (courier_id is null and status in ('placed', 'accepted', 'preparing') and public.is_approved_courier())
  with check (
    courier_id in (
      select id from public.providers
      where owner_id = auth.uid() and type = 'driver' and status = 'approved'
    )
  );

drop policy if exists orders_update_courier_own on public.orders;
create policy orders_update_courier_own on public.orders for update
  using (courier_id in (select id from public.providers where owner_id = auth.uid()))
  with check (courier_id in (select id from public.providers where owner_id = auth.uid()));

-- The timeline row a courier or seller writes must belong to an order he is on;
-- the policies above already restrict which orders those are.

commit;
