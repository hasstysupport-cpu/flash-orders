-- reviews with photos and reactions, and support tickets as a thread.

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  subject text not null,
  status text not null default 'open' check (status in ('open','answered','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists support_tickets_user on public.support_tickets (user_id, created_at desc);
alter table public.support_tickets enable row level security;
drop policy if exists support_tickets_own on public.support_tickets;
create policy support_tickets_own on public.support_tickets for select to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
drop policy if exists support_tickets_insert on public.support_tickets;
create policy support_tickets_insert on public.support_tickets for insert to authenticated
  with check (user_id = auth.uid());

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  sender_role text not null check (sender_role in ('customer','admin')),
  body text not null check (length(btrim(body)) between 1 and 2000),
  photo_url text,
  created_at timestamptz not null default now()
);
create index if not exists support_messages_ticket on public.support_messages (ticket_id, created_at);
alter table public.support_messages enable row level security;
drop policy if exists support_messages_read on public.support_messages;
create policy support_messages_read on public.support_messages for select to authenticated using (
  exists (
    select 1 from public.support_tickets t
    where t.id = ticket_id
      and (t.user_id = auth.uid() or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  )
);
drop policy if exists support_messages_write on public.support_messages;
create policy support_messages_write on public.support_messages for insert to authenticated with check (
  sender_id = auth.uid()
  and exists (
    select 1 from public.support_tickets t
    where t.id = ticket_id
      and (t.user_id = auth.uid() or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  )
);

create or replace function public.flash_support_reply() returns trigger
language plpgsql security definer as $$
declare
  owner uuid;
begin
  select user_id into owner from public.support_tickets where id = new.ticket_id;
  update public.support_tickets
     set status = case when new.sender_role = 'admin' then 'answered' else 'open' end,
         updated_at = now()
   where id = new.ticket_id;
  if new.sender_role = 'admin' and owner is not null then
    insert into public.notifications (user_id, kind, title, body)
    values (owner, 'support', 'رد على تذكرتك', left(new.body, 120));
  end if;
  return new;
end;
$$;
drop trigger if exists support_reply on public.support_messages;
create trigger support_reply after insert on public.support_messages
for each row execute function public.flash_support_reply();
