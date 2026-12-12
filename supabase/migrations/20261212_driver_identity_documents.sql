-- Driver identity documents: an encrypted ID number, private photos, and reads
-- that only an admin session can make.
--
-- What a driver uploads to be verified (national ID card, selfie, vehicle
-- photo, vehicle papers) is the most sensitive data this project holds. Two
-- rules, both enforced in the database rather than in a screen:
--
--   1. Nothing about an ID document is readable by anyone but an admin. The
--      photos sit in the private `identity` bucket (own folder, admin only) and
--      the ID number is never stored as text: it is encrypted with a key that
--      lives in Supabase Vault, not in a column, a file or the repo.
--   2. The customer sees the driver's face and vehicle, nothing else. Those two
--      copies live in `driver-public`, which is now private too: the app mints
--      short-lived signed URLs with the signed-in user's own session. No driver
--      photo has a permanent public URL any more.

-- --- the columns -----------------------------------------------------------

-- The national ID number, encrypted. bytea, not text: a plain column would leak
-- through every backup, dump and dashboard the table is copied into.
alter table public.providers add column if not exists id_number_enc bytea;

-- The vehicle papers are their own document. `bike_photo_path` was already
-- taken by the bike photo in the rides flow, so the papers get a named column
-- instead of being overloaded onto it.
alter table public.providers add column if not exists vehicle_papers_path text;

-- `vehicle_photo_path` is the customer-facing vehicle photo the app writes, so
-- the verification copy gets its own column instead of fighting it for the same
-- field. Same reason `selfie_path` and `id_photo_path` hold the verification
-- copies: the app's customer-facing face photo is `photo_path`.
alter table public.providers add column if not exists doc_vehicle_path text;

comment on column public.providers.id_number_enc is
  'National ID number, pgp_sym_encrypt with the key in Vault (driver_id_number_key). Decrypt only through admin_driver_documents().';
comment on column public.providers.id_photo_path is
  'Object path in the private identity bucket: the national ID card photo.';
comment on column public.providers.selfie_path is
  'Object path in the private identity bucket: the verification selfie.';
comment on column public.providers.vehicle_papers_path is
  'Object path in the private identity bucket: the vehicle papers photo.';
comment on column public.providers.doc_vehicle_path is
  'Object path in the private identity bucket: the vehicle photo sent for verification.';

-- --- the key ---------------------------------------------------------------

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'driver_id_number_key') then
    perform vault.create_secret(
      encode(gen_random_bytes(32), 'hex'),
      'driver_id_number_key',
      'Symmetric key for providers.id_number_enc'
    );
  end if;
end $$;

-- Only the security definer functions below read the key. Nothing reachable
-- from the app or from PostgREST can call this: it is revoked from every API
-- role and kept for the functions' own use.
create or replace function public.driver_id_key()
returns text
language sql
stable
security definer
set search_path = public, vault
as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'driver_id_number_key'
$$;

revoke all on function public.driver_id_key() from public;
revoke all on function public.driver_id_key() from anon, authenticated;

-- --- what the driver submits ----------------------------------------------

-- Called from the app after the photos are uploaded. The caller can only touch
-- his own driver application, and the ID number is encrypted on the way in, so
-- the plain value never lands in a row, a log or a replica.
create or replace function public.driver_submit_documents(
  p_provider_id uuid,
  p_id_number text,
  p_selfie_path text,
  p_vehicle_photo_path text,
  p_id_card_path text,
  p_vehicle_papers_path text
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not exists (
    select 1 from public.providers
    where id = p_provider_id and owner_id = auth.uid() and type = 'driver'
  ) then
    raise exception 'not your driver application';
  end if;

  update public.providers set
    id_number_enc = case
      when p_id_number is null or btrim(p_id_number) = '' then id_number_enc
      else extensions.pgp_sym_encrypt(btrim(p_id_number), public.driver_id_key())
    end,
    selfie_path = coalesce(nullif(p_selfie_path, ''), selfie_path),
    doc_vehicle_path = coalesce(nullif(p_vehicle_photo_path, ''), doc_vehicle_path),
    id_photo_path = coalesce(nullif(p_id_card_path, ''), id_photo_path),
    vehicle_papers_path = coalesce(nullif(p_vehicle_papers_path, ''), vehicle_papers_path),
    submitted_at = now(),
    updated_at = now()
  where id = p_provider_id;
end $$;

grant execute on function public.driver_submit_documents(uuid, text, text, text, text, text)
  to authenticated;

-- --- what the panel reads --------------------------------------------------

-- Admin only, and every read is written to admin_audit: a screen that opens
-- someone's national ID leaves a record of who opened it and when.
create or replace function public.admin_driver_documents(p_provider_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_provider public.providers%rowtype;
  v_id_number text;
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;

  select * into v_provider from public.providers where id = p_provider_id;
  if not found then
    raise exception 'driver not found';
  end if;

  if v_provider.id_number_enc is not null then
    v_id_number := extensions.pgp_sym_decrypt(v_provider.id_number_enc, public.driver_id_key());
  end if;

  insert into public.admin_audit (actor_id, action, target_profile_id, target_phone, note)
  values (
    auth.uid(),
    'driver_documents_viewed',
    v_provider.owner_id,
    v_provider.phone,
    'driver ' || v_provider.id::text
  );

  return jsonb_build_object(
    'id_number', v_id_number,
    'selfie_path', v_provider.selfie_path,
    'vehicle_photo_path', v_provider.doc_vehicle_path,
    'id_card_path', v_provider.id_photo_path,
    'vehicle_papers_path', v_provider.vehicle_papers_path,
    'submitted_at', v_provider.submitted_at
  );
end $$;

grant execute on function public.admin_driver_documents(uuid) to authenticated;

-- --- storage ---------------------------------------------------------------

-- The customer-facing copies (face, vehicle) stop being public. A driver's face
-- is not something that should answer to a URL anyone can forward; the app signs
-- it for five minutes at a time instead.
update storage.buckets set public = false where id = 'driver-public';

drop policy if exists driver_public_read on storage.objects;
create policy driver_public_read on storage.objects
  for select to authenticated
  using (bucket_id = 'driver-public');

-- The verification bucket must stay private and admin-only. These are already
-- the policies in place; they are re-stated so a later migration cannot quietly
-- drop them without this file showing the intent.
update storage.buckets set public = false where id = 'identity';

drop policy if exists identity_own_select on storage.objects;
create policy identity_own_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'identity'
    and ((storage.foldername(name))[1] = (auth.uid())::text or public.is_admin())
  );

drop policy if exists identity_own_insert on storage.objects;
create policy identity_own_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'identity'
    and (storage.foldername(name))[1] = (auth.uid())::text
  );
