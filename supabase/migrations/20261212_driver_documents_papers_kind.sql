-- Accept the fourth driver document: vehicle papers.
--
-- The app submits four documents (ID card, selfie, vehicle photo, vehicle
-- papers) and writes one driver_documents row per kind, but the table's kind
-- check only listed the first three, so the papers row was refused with 23514
-- and a four-document registration could never complete.
--
-- Widening a check constraint never rejects a value that used to be accepted, so
-- every older build that writes three kinds keeps working untouched. The only
-- reader of this table (the driver account screen) renders rows generically and
-- already carries a label for papers, and the panel does not read the table at
-- all: it reads the four paths from providers through admin_driver_documents().
--
-- Applied to the Flash backend on 2026-12-12 20:30 EET in one transaction.
-- Rollback, only while no row has kind = 'papers':
--   alter table public.driver_documents drop constraint driver_documents_kind_check;
--   alter table public.driver_documents add constraint driver_documents_kind_check
--     check (kind = any (array['id_card','selfie','vehicle']));

alter table public.driver_documents drop constraint driver_documents_kind_check;

alter table public.driver_documents add constraint driver_documents_kind_check
  check (kind = any (array['id_card', 'selfie', 'vehicle', 'papers']));
