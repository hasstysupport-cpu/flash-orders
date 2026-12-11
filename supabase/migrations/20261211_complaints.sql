-- Complaints: a separate queue from the support chat. Nobody replies to a
-- complaint; it is a ticket with a status, and the status is the answer.

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  role text not null default 'customer',
  screen text,
  category text,
  body text not null,
  photo_url text,
  status text not null default 'open',
  admin_note text,
  fixed_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint complaints_status_check check (status in ('open','fixing','closed'))
);

create index if not exists complaints_status_idx on public.complaints (status, created_at desc);
create index if not exists complaints_user_idx on public.complaints (user_id, created_at desc);

alter table public.complaints enable row level security;

drop policy if exists complaints_own_insert on public.complaints;
create policy complaints_own_insert on public.complaints
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists complaints_own_read on public.complaints;
create policy complaints_own_read on public.complaints
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists complaints_admin_all on public.complaints;
create policy complaints_admin_all on public.complaints
  for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

grant select, insert on public.complaints to authenticated;

insert into storage.buckets (id, name, public) values ('complaints','complaints',false)
on conflict (id) do nothing;

drop policy if exists complaints_files_owner_write on storage.objects;
create policy complaints_files_owner_write on storage.objects
  for insert to authenticated
  with check (bucket_id = 'complaints' and (storage.foldername(name))[1] = (auth.uid())::text);

drop policy if exists complaints_files_read on storage.objects;
create policy complaints_files_read on storage.objects
  for select to authenticated
  using (bucket_id = 'complaints' and ((storage.foldername(name))[1] = (auth.uid())::text
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')));
