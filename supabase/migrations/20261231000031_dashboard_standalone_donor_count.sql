-- Keep the dashboard donor total accurate for both member-linked and standalone donors.
create or replace function public.get_admin_dashboard_stats()
returns table (
  titles bigint,
  total_copies bigint,
  available_copies bigint,
  issued_copies bigint,
  active_loans bigint,
  overdue_loans bigint,
  issued_this_month bigint,
  active_members bigint,
  inactive_members bigint,
  new_members_this_month bigint,
  donations_this_month numeric,
  donations_this_year numeric,
  published_notices bigint,
  consenting_donors bigint
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_month_start timestamptz := date_trunc('month', now());
  v_year integer := extract(year from current_date)::integer;
  v_month integer := extract(month from current_date)::integer;
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required';
  end if;

  return query
  select
    (select count(*) from public.books b where b.archived_at is null),
    (select count(*) from public.book_inventory bi join public.books b on b.id = bi.book_id where b.archived_at is null),
    (select count(*) from public.book_inventory bi join public.books b on b.id = bi.book_id where b.archived_at is null and bi.status = 'available'),
    (select count(*) from public.book_inventory bi join public.books b on b.id = bi.book_id where b.archived_at is null and bi.status = 'issued'),
    (select count(*) from public.loans l where l.returned_at is null),
    (select count(*) from public.loans l where l.returned_at is null and l.due_at < v_now),
    (select count(*) from public.loans l where l.issued_at >= v_month_start),
    (select count(*) from public.members m where m.is_active),
    (select count(*) from public.members m where not m.is_active),
    (select count(*) from public.members m where m.created_at >= v_month_start),
    coalesce((select sum(d.amount) from public.donations d where d.year = v_year and d.month = v_month and d.status in ('paid', 'partial')), 0),
    coalesce((select sum(d.amount) from public.donations d where d.year = v_year and d.status in ('paid', 'partial')), 0),
    (select count(*) from public.notices n where n.published),
    (select count(*) from public.blood_donors bd
      left join public.members m on m.id = bd.member_id
      where bd.consent
        and bd.is_active
        and (bd.member_id is null or m.is_active));
end;
$$;

revoke all on function public.get_admin_dashboard_stats() from public, anon;
grant execute on function public.get_admin_dashboard_stats() to authenticated;
