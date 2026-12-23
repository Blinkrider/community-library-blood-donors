-- One row per physical copy (Part 6). Each copy is tracked independently of
-- the book's catalog record, with its own code and status.

create table public.book_inventory (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  copy_code text not null unique,
  status text not null default 'available'
    check (status in ('available', 'issued', 'damaged', 'lost', 'under_maintenance')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_book_inventory_set_updated_at
  before update on public.book_inventory
  for each row execute function public.set_updated_at();

create index idx_book_inventory_book_id on public.book_inventory(book_id);
create index idx_book_inventory_status on public.book_inventory(status);
