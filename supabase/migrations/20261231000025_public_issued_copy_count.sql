-- Add a public aggregate count of issued copies without exposing borrower IDs.
create or replace view public.book_catalog_public
with (security_invoker = false)
as
select
  b.id,
  b.title,
  b.original_title,
  b.category_id,
  c.name as category_name,
  b.publisher_id,
  p.name as publisher_name,
  b.language_id,
  l.name as language_name,
  b.edition,
  b.volume,
  b.isbn,
  b.publication_year,
  b.description,
  b.cover_url,
  b.added_at,
  count(bi.id) as total_copies,
  count(bi.id) filter (where bi.status = 'available') as available_copies,
  coalesce((
    select string_agg(a.name, ', ' order by a.name)
    from public.book_authors ba
    join public.authors a on a.id = ba.author_id
    where ba.book_id = b.id
  ), '') as author_names,
  count(bi.id) filter (where bi.status = 'issued') as issued_copies
from public.books b
left join public.categories c on c.id = b.category_id
left join public.publishers p on p.id = b.publisher_id
left join public.languages l on l.id = b.language_id
left join public.book_inventory bi on bi.book_id = b.id
where b.archived_at is null
group by b.id, c.name, p.name, l.name;

grant select on public.book_catalog_public to anon, authenticated;
