-- The two columns their promo-code page writes and the live table never had.
--
-- promo_codes already existed in the live project (created by hand, one row:
-- FLASH10) with the shape their migration assumes minus two columns: created_by
-- and updated_at. Their migration says `create table if not exists`, so it can
-- never add them, and both their page and their count_promo_use trigger write
-- updated_at. Applied before their migration, this makes that file a no-op on
-- the table and leaves their trigger able to run.

alter table public.promo_codes
  add column if not exists created_by uuid references public.profiles (id) on delete set null;

alter table public.promo_codes
  add column if not exists updated_at timestamptz not null default now();

-- The rows that were already there get their own creation time, not the moment
-- this ran.
update public.promo_codes
   set updated_at = created_at
 where updated_at > created_at;
