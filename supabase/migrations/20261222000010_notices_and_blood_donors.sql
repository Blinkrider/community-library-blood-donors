-- Notices (Part 4 notice board) and blood donors (Part 2.1 public directory,
-- opt-in via consent). blood_donors itself stays admin/owner-only in RLS;
-- the next migration adds public-facing views for the directory.

create table public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  published boolean not null default false,
  posted_at timestamptz not null default now(),
  created_by uuid references public.members(id)
);

create index idx_notices_published_posted_at on public.notices(published, posted_at desc);

create table public.blood_donors (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null unique references public.members(id) on delete cascade,
  blood_group text not null,
  consent boolean not null default false,
  is_available boolean not null default true,
  updated_at timestamptz not null default now()
);

create trigger trg_blood_donors_set_updated_at
  before update on public.blood_donors
  for each row execute function public.set_updated_at();
