-- Round two of the Fuwwah ground data: approximate coordinates, the trading
-- corridor's operating status, and landmarks as their own layer.
--
-- The rules stay the same as round one: nothing imported is open for orders,
-- nothing without a coordinate gets an invented one, and every row carries its
-- source and how sure we are.

begin;

alter table public.providers
  add column if not exists business_status       text check (business_status in ('operating', 'unconfirmed')),
  add column if not exists status_evidence_date  date,
  add column if not exists status_note           text;

alter table public.providers drop constraint if exists providers_coord_precision_check;
alter table public.providers
  add constraint providers_coord_precision_check
  check (coord_precision in ('exact', 'shared_low_precision', 'approximate', 'area_centre', 'none'));

-- Landmarks are what a courier navigates by: a mosque, a square, a bridge. They
-- are not sellers, so they live in their own table and never appear in the shop
-- list or in search results for something to order.
create table if not exists public.landmarks (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  kind         text,
  area_text    text,
  lat          double precision,
  lng          double precision,
  source_url   text,
  confidence   text check (confidence in ('confirmed', 'single_source', 'unverified')),
  verified     boolean not null default false,
  notes        text,
  imported_at  timestamptz,
  created_at   timestamptz not null default now(),
  unique (name)
);

create index if not exists landmarks_coords_idx on public.landmarks (lat, lng);

alter table public.landmarks enable row level security;

drop policy if exists landmarks_select_all on public.landmarks;
create policy landmarks_select_all on public.landmarks for select using (true);

drop policy if exists landmarks_admin_all on public.landmarks;
create policy landmarks_admin_all on public.landmarks for all
  using (public.is_admin()) with check (public.is_admin());

commit;
