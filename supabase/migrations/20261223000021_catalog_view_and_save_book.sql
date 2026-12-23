-- Phase 4: expose author names in book_catalog_public (appended at the end)
-- and add an admin-only transactional RPC to create/update a book and its authors.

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
  coalesce(
    (
      select string_agg(a.name, ', ' order by a.name)
      from public.book_authors ba
      join public.authors a on a.id = ba.author_id
      where ba.book_id = b.id
    ),
    ''
  ) as author_names
from public.books b
left join public.categories c on c.id = b.category_id
left join public.publishers p on p.id = b.publisher_id
left join public.languages l on l.id = b.language_id
left join public.book_inventory bi on bi.book_id = b.id
where b.archived_at is null
group by b.id, c.name, p.name, l.name;

grant select on public.book_catalog_public to anon, authenticated;

create or replace function public.save_book_with_authors(
  p_book_id uuid default null,
  p_title text default null,
  p_original_title text default null,
  p_category_id uuid default null,
  p_publisher_id uuid default null,
  p_language_id uuid default null,
  p_edition text default null,
  p_volume text default null,
  p_isbn text default null,
  p_publication_year integer default null,
  p_description text default null,
  p_cover_url text default null,
  p_author_ids uuid[] default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_book_id uuid;
  v_title text := nullif(btrim(coalesce(p_title, '')), '');
  v_admin_id uuid := public.current_member_id();
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required';
  end if;

  if v_title is null then
    raise exception 'Book title is required';
  end if;

  if p_book_id is null then
    insert into public.books (
      title, original_title, category_id, publisher_id, language_id,
      edition, volume, isbn, publication_year, description, cover_url
    )
    values (
      v_title,
      nullif(btrim(coalesce(p_original_title, '')), ''),
      p_category_id,
      p_publisher_id,
      p_language_id,
      nullif(btrim(coalesce(p_edition, '')), ''),
      nullif(btrim(coalesce(p_volume, '')), ''),
      nullif(btrim(coalesce(p_isbn, '')), ''),
      p_publication_year,
      nullif(btrim(coalesce(p_description, '')), ''),
      nullif(btrim(coalesce(p_cover_url, '')), '')
    )
    returning id into v_book_id;
  else
    update public.books
    set
      title = v_title,
      original_title = nullif(btrim(coalesce(p_original_title, '')), ''),
      category_id = p_category_id,
      publisher_id = p_publisher_id,
      language_id = p_language_id,
      edition = nullif(btrim(coalesce(p_edition, '')), ''),
      volume = nullif(btrim(coalesce(p_volume, '')), ''),
      isbn = nullif(btrim(coalesce(p_isbn, '')), ''),
      publication_year = p_publication_year,
      description = nullif(btrim(coalesce(p_description, '')), ''),
      cover_url = nullif(btrim(coalesce(p_cover_url, '')), '')
    where id = p_book_id
    returning id into v_book_id;

    if v_book_id is null then
      raise exception 'Book % not found', p_book_id;
    end if;

    delete from public.book_authors where book_id = v_book_id;
  end if;

  if coalesce(array_length(p_author_ids, 1), 0) > 0 then
    insert into public.book_authors (book_id, author_id)
    select v_book_id, aid
    from unnest(p_author_ids) as aid
    on conflict do nothing;
  end if;

  insert into public.activity_logs (admin_id, action, table_name, record_id, new_data)
  values (
    v_admin_id,
    case when p_book_id is null then 'create_book' else 'update_book' end,
    'books',
    v_book_id,
    jsonb_build_object('title', v_title, 'author_ids', to_jsonb(coalesce(p_author_ids, '{}'::uuid[])))
  );

  return v_book_id;
end;
$$;

revoke all on function public.save_book_with_authors(
  uuid, text, text, uuid, uuid, uuid, text, text, text, integer, text, text, uuid[]
) from public, anon;

grant execute on function public.save_book_with_authors(
  uuid, text, text, uuid, uuid, uuid, text, text, text, integer, text, text, uuid[]
) to authenticated;
