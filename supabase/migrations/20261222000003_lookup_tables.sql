-- Categories, languages, authors, publishers -- the independently managed
-- catalog "building blocks" from spec Part 5.3-5.5. All admin-editable from
-- day one, none hardcoded in the frontend.

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  parent_id uuid references public.categories(id) on delete set null,
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.languages (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  code text unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.authors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  original_name text,
  biography text,
  image_url text,
  created_at timestamptz not null default now()
);

create table public.publishers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  description text,
  website text,
  created_at timestamptz not null default now()
);

-- Fast "search as you type" on author/publisher name (Phase 5.6).
create index idx_authors_name_trgm on public.authors using gin (name gin_trgm_ops);
create index idx_publishers_name_trgm on public.publishers using gin (name gin_trgm_ops);
create index idx_categories_parent_id on public.categories(parent_id);
