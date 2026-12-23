-- Books (one row per title, Part 5.2) and book_authors (join table so a book
-- can have more than one author, Part 5.4). Physical copies live separately
-- in book_inventory (next migration) so one title can have many copies.

create table public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  original_title text,
  category_id uuid references public.categories(id) on delete restrict,
  publisher_id uuid references public.publishers(id) on delete set null,
  language_id uuid references public.languages(id) on delete restrict,
  edition text,
  volume text,
  isbn text,
  publication_year integer,
  description text,
  cover_url text,
  added_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table public.book_authors (
  book_id uuid not null references public.books(id) on delete cascade,
  author_id uuid not null references public.authors(id) on delete cascade,
  primary key (book_id, author_id)
);

create trigger trg_books_set_updated_at
  before update on public.books
  for each row execute function public.set_updated_at();

create index idx_books_category_id on public.books(category_id);
create index idx_books_publisher_id on public.books(publisher_id);
create index idx_books_language_id on public.books(language_id);
create index idx_books_title_trgm on public.books using gin (title gin_trgm_ops);
create index idx_books_original_title_trgm on public.books using gin (original_title gin_trgm_ops);
create index idx_book_authors_author_id on public.book_authors(author_id);
