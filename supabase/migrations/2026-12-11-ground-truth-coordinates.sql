-- Ground data for Fuwwah: where a place actually is, and how much we trust it.
--
-- Two things this adds and one rule it keeps:
--   1. providers get their own coordinates, so a shop can stand at its door
--      instead of at the centre of its area.
--   2. every row can say where it came from and how confident we are, so an
--      imported candidate is never confused with something we verified.
--   3. The rule: nothing imported is a confirmed storefront. Imported rows land
--      as status 'pending' with verified = false and is_open = false, which the
--      app's own policies already hide from customers.

begin;

alter table public.providers
  add column if not exists lat              double precision,
  add column if not exists lng              double precision,
  add column if not exists coord_precision  text check (coord_precision in ('exact', 'shared_low_precision', 'area_centre', 'none')),
  add column if not exists source_url       text,
  add column if not exists source_name      text,
  add column if not exists confidence       text check (confidence in ('confirmed', 'single_source', 'unverified')),
  add column if not exists verified         boolean not null default false,
  add column if not exists address_text     text,
  add column if not exists imported_at      timestamptz;

create index if not exists providers_coords_idx on public.providers (lat, lng) where lat is not null;
create index if not exists providers_confidence_idx on public.providers (confidence);

alter table public.areas
  add column if not exists source_url  text,
  add column if not exists source_name text,
  add column if not exists confidence  text check (confidence in ('confirmed', 'single_source', 'unverified')),
  add column if not exists verified    boolean not null default false,
  add column if not exists kind        text,
  add column if not exists imported_at timestamptz;

-- The ten areas the app started with were verified by hand against OpenStreetMap
-- when they were seeded, so they are marked as such rather than left blank.
update public.areas
   set verified = true,
       confidence = coalesce(confidence, 'confirmed'),
       source_name = coalesce(source_name, 'seed')
 where imported_at is null;

commit;
