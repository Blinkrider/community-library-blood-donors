-- Read-only RPC for signed-in active members to view their own current and
-- past loans (with book_title and copy_code) without opening book_inventory
-- to direct member/public queries.

create or replace function public.get_my_loans()
returns table (
  loan_id uuid,
  book_id uuid,
  book_title text,
  copy_code text,
  issued_at timestamptz,
  due_at timestamptz,
  returned_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    l.id as loan_id,
    b.id as book_id,
    b.title as book_title,
    bi.copy_code,
    l.issued_at,
    l.due_at,
    l.returned_at
  from public.loans l
  join public.members m on m.id = l.member_id
  join public.book_inventory bi on bi.id = l.book_copy_id
  join public.books b on b.id = bi.book_id
  where m.auth_user_id = auth.uid()
    and m.is_active = true
  order by l.returned_at is not null, l.issued_at desc;
$$;

revoke all on function public.get_my_loans() from public, anon;
grant execute on function public.get_my_loans() to authenticated;
