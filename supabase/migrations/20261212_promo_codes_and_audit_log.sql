-- ===========================================================================
-- REVIEW ONLY - NOT FOR APPLICATION. Read the header before using this file.
-- ===========================================================================
-- Promo codes the panel issues and the app redeems, and the audit table the
-- panel's new log page reads.
--
-- Two separate pieces in one file because they landed together, and both are
-- additive: nothing here drops a column, rewrites a row or touches a table the
-- rides app reads.
--
--   * public.promo_codes: the codes themselves. The customer app already asks
--     this table for a code before it shows a discount (src/lib/api.js,
--     findPromoCode), and the order row already carries `promo_code` and
--     `discount`. Until this table exists the lookup answers nothing, so a code
--     can never be redeemed. Reads are open to signed-in customers for live
--     codes only; writes stay with the service role, which is what the panel
--     uses.
--   * public.admin_audit: the panel has been writing to this table since the
--     password-reset work (admin/app/actions/admin.js), but no migration ever
--     created it: it was made by hand in the project. `create table if not
--     exists` is therefore a no-op on the live database and only helps a fresh
--     one. The page reads it, so the shape is written down here.
--
-- REVIEW ONLY. DO NOT APPLY.
--
-- This file has not been run anywhere, and it is not ready to be applied. Two
-- known gaps in the promo path block integration and must be settled first:
--   1. the discount is computed in the app and stored as sent, so a modified
--      client can post a larger discount than the code allows;
--   2. two orders landing in the same instant can both pass the max_uses check.
-- Shipping this before those are fixed would put an abusable promo path in
-- front of customers. The side that wrote it will not run it. Whoever
-- integrates it decides when and how, after those two are resolved.

begin;

-- ---------------------------------------------------------------------------
-- promo codes
-- ---------------------------------------------------------------------------

create table if not exists public.promo_codes (
  id          uuid primary key default gen_random_uuid(),
  code        text not null,
  -- 'percent' takes value% off the order subtotal; 'amount' takes value pounds.
  kind        text not null default 'percent' check (kind in ('percent', 'amount')),
  value       numeric(10, 2) not null check (value > 0),
  min_order   numeric(10, 2) not null default 0 check (min_order >= 0),
  -- null max_uses means unlimited; uses is what the app shows the seller.
  max_uses    integer check (max_uses is null or max_uses > 0),
  uses        integer not null default 0 check (uses >= 0),
  -- null provider_id means the code works in every shop. A code issued for one
  -- shop is refused by the app on any other shop's cart.
  provider_id uuid references public.providers (id) on delete cascade,
  starts_at   timestamptz,
  ends_at     timestamptz,
  active      boolean not null default true,
  note        text,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- One row per code, whatever case it was typed in: the app upper-cases what the
-- customer types, and the panel upper-cases what the admin saves.
create unique index if not exists promo_codes_code_key on public.promo_codes (upper(code));
create index if not exists promo_codes_live_idx on public.promo_codes (active, ends_at);

alter table public.promo_codes enable row level security;

-- A signed-in customer may read a code that is live right now. A code that is
-- switched off, not started, finished or used up answers zero rows, which is
-- exactly the answer the app turns into «الكود مش موجود أو متوقف». The row is
-- still readable in full, so the app can show the value it saved.
drop policy if exists promo_codes_read_live on public.promo_codes;
create policy promo_codes_read_live on public.promo_codes for select to authenticated
  using (
    active
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at >= now())
    and (max_uses is null or uses < max_uses)
  );

-- Redeeming a code moves its counter in the same transaction as the order. The
-- trigger is security definer because the customer inserting the order has no
-- update right on the code row. It never blocks an order: a code that is gone
-- by the time the order lands simply stops counting.
create or replace function public.count_promo_use()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.promo_code is not null and length(trim(new.promo_code)) > 0 then
    update public.promo_codes
       set uses = uses + 1,
           updated_at = now()
     where upper(code) = upper(trim(new.promo_code));
  end if;
  return new;
end;
$$;

drop trigger if exists orders_count_promo_use on public.orders;
create trigger orders_count_promo_use
after insert on public.orders
for each row execute function public.count_promo_use();

-- ---------------------------------------------------------------------------
-- admin audit
-- ---------------------------------------------------------------------------
-- Every row is one thing an admin did: who (actor_id), what (action, a short
-- machine code), and the detail (note). The panel's log page reads it newest
-- first and turns the code into Arabic.

create table if not exists public.admin_audit (
  id         uuid primary key default gen_random_uuid(),
  actor_id   uuid references public.profiles (id) on delete set null,
  action     text not null,
  note       text,
  created_at timestamptz not null default now()
);

-- The table may already exist from the live project with the shape above. The
-- indexes and the policy are only added when the columns they need are really
-- there, so this file cannot fail halfway on a table somebody made by hand.
do $$
begin
  if exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'admin_audit' and column_name = 'created_at'
  ) then
    execute 'create index if not exists admin_audit_time_idx on public.admin_audit (created_at desc)';
  end if;

  if exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'admin_audit' and column_name = 'action'
  ) then
    execute 'create index if not exists admin_audit_action_idx on public.admin_audit (action, created_at desc)';
  end if;
end;
$$;

alter table public.admin_audit enable row level security;

-- The panel reads this table with the service role, which bypasses RLS; this
-- policy is for anything reading it with a user's own token, so an audit trail
-- is never visible to a customer or a seller.
drop policy if exists admin_audit_admin_read on public.admin_audit;
create policy admin_audit_admin_read on public.admin_audit for select
  using (public.is_admin());

commit;
