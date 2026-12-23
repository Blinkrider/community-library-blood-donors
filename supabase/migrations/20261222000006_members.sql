-- Members (Part 7.1). auth_user_id links to Supabase Auth -- phone+password
-- login (Part 7.2) is handled by Supabase Auth itself; this row carries the
-- library-specific profile data. Admins create these rows; members never
-- write to this table themselves (enforced in RLS, not just the UI).

create table public.members (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  name text not null,
  phone text not null unique,
  address text,
  blood_group text,
  monthly_pledge numeric(10, 2) check (monthly_pledge is null or monthly_pledge >= 0),
  is_admin boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_members_set_updated_at
  before update on public.members
  for each row execute function public.set_updated_at();

create index idx_members_auth_user_id on public.members(auth_user_id);
