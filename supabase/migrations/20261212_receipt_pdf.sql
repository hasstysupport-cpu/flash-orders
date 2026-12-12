-- The receipt PDF, kept where both sides can find it.
--
-- The phone already draws the receipt and can print it; what was missing is the
-- file: receipts.pdf_path was never written, so a receipt existed only as long
-- as that screen was open. Now the phone renders the PDF once, uploads it to the
-- private `receipts` bucket under its owner's folder, and the row points at it.
-- The same shape as the complaints bucket: the owner writes and reads, the admin
-- reads.

drop policy if exists receipts_files_owner_write on storage.objects;
create policy receipts_files_owner_write on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists receipts_files_owner_read on storage.objects;
create policy receipts_files_owner_read on storage.objects for select to authenticated
  using (
    bucket_id = 'receipts'
    and ((storage.foldername(name))[1] = auth.uid()::text or is_admin())
  );

-- The customer may attach the file to his own receipt; the admin may attach to
-- any. SECURITY DEFINER so the update does not depend on a write policy on
-- receipts, which stays read-only for customers on purpose: the row is issued by
-- the trigger, not by the client.
create or replace function public.receipt_attach_pdf(p_order uuid, p_path text, p_size integer)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_number text;
begin
  select o.customer_id into v_owner from public.orders o where o.id = p_order;
  if v_owner is null then
    raise exception 'order not found';
  end if;
  if v_owner <> auth.uid() and not is_admin() then
    raise exception 'not your order';
  end if;

  update public.receipts
     set pdf_path = p_path,
         byte_size = p_size
   where order_id = p_order
  returning number into v_number;

  if v_number is null then
    raise exception 'no receipt for this order yet';
  end if;
  return v_number;
end;
$$;

revoke all on function public.receipt_attach_pdf(uuid, text, integer) from public;
grant execute on function public.receipt_attach_pdf(uuid, text, integer) to authenticated;
