-- Voluntary donations (Part 9). One row per member per month/year -- the
-- unique constraint is what makes "re-entry updates it, not duplicates"
-- (spec Part 9.2) enforceable via an upsert (ON CONFLICT) at the app level.

create table public.donations (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  year integer not null check (year >= 2000),
  month integer not null check (month between 1 and 12),
  amount numeric(10, 2) not null check (amount >= 0),
  status text not null default 'paid' check (status in ('paid', 'unpaid', 'partial')),
  paid_at date,
  payment_method text check (payment_method in ('cash', 'bkash', 'nagad', 'other')),
  received_by uuid references public.members(id),
  note text,
  created_at timestamptz not null default now(),
  unique (member_id, year, month)
);

create index idx_donations_member_id on public.donations(member_id);
create index idx_donations_year_month on public.donations(year, month);
