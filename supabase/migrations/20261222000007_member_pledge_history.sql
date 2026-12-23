-- History of a member's monthly pledge amount over time (Part 9.1: changing
-- a future pledge must never alter past donation records -- this table is
-- what lets the app show "pledge was X until <date>, then Y" without ever
-- rewriting donations rows).

create table public.member_pledge_history (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  amount numeric(10, 2) not null check (amount >= 0),
  effective_from date not null default current_date,
  effective_until date,
  changed_by uuid references public.members(id),
  created_at timestamptz not null default now()
);

create index idx_member_pledge_history_member_id on public.member_pledge_history(member_id);
