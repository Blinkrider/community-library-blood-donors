-- Prevent deleting any author or publisher still used by books, matching
-- categories and languages (which already use ON DELETE RESTRICT).
-- Also add an atomic admin-only RPC to move/merge lookup items before delete.

alter table public.book_authors
  drop constraint if exists book_authors_author_id_fkey;

alter table public.book_authors
  add constraint book_authors_author_id_fkey
  foreign key (author_id) references public.authors(id) on delete restrict;

alter table public.books
  drop constraint if exists books_publisher_id_fkey;

alter table public.books
  add constraint books_publisher_id_fkey
  foreign key (publisher_id) references public.publishers(id) on delete restrict;

create or replace function public.merge_lookup_items(
  p_kind text,
  p_source_id uuid,
  p_target_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required';
  end if;

  if p_source_id is null or p_target_id is null or p_source_id = p_target_id then
    raise exception 'Source and target must be different valid IDs';
  end if;

  if p_kind = 'category' then
    update public.books set category_id = p_target_id where category_id = p_source_id;
    delete from public.categories where id = p_source_id;
  elsif p_kind = 'publisher' then
    update public.books set publisher_id = p_target_id where publisher_id = p_source_id;
    delete from public.publishers where id = p_source_id;
  elsif p_kind = 'language' then
    update public.books set language_id = p_target_id where language_id = p_source_id;
    delete from public.languages where id = p_source_id;
  elsif p_kind = 'author' then
    insert into public.book_authors (book_id, author_id)
    select book_id, p_target_id
    from public.book_authors
    where author_id = p_source_id
    on conflict do nothing;

    delete from public.book_authors where author_id = p_source_id;
    delete from public.authors where id = p_source_id;
  else
    raise exception 'Unsupported lookup kind: %', p_kind;
  end if;
end;
$$;

revoke all on function public.merge_lookup_items(text, uuid, uuid) from public, anon;
grant execute on function public.merge_lookup_items(text, uuid, uuid) to authenticated;
