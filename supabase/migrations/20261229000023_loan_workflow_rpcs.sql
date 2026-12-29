-- Phase 7: Atomic, admin-only loan workflow RPC functions.
-- Reuses existing triggers:
--   - trg_sync_inventory_status (updates book_inventory.status, blocks bad states)
--   - trg_log_loan_event        (writes loan_history: issued / renewed / returned)
-- Each RPC writes ONLY to activity_logs (triggers never write activity_logs),
-- so neither loan_history nor activity_logs gets duplicate rows.

create or replace function public.issue_book(
  p_book_copy_id uuid,
  p_member_id uuid,
  p_due_at timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_id uuid := public.current_member_id();
  v_member_active boolean;
  v_copy_status text;
  v_copy_code text;
  v_book_archived_at timestamptz;
  v_loan_id uuid;
begin
  if not public.is_admin() or v_admin_id is null then
    raise exception 'Admin privileges required';
  end if;

  if p_book_copy_id is null then
    raise exception 'Book copy is required';
  end if;

  if p_member_id is null then
    raise exception 'Member is required';
  end if;

  if p_due_at is not null and p_due_at <= now() then
    raise exception 'Due date must be in the future';
  end if;

  select m.is_active
    into v_member_active
    from public.members m
    where m.id = p_member_id
    for share;

  if not found then
    raise exception 'Member % not found', p_member_id;
  end if;

  if not v_member_active then
    raise exception 'Member % is inactive and cannot borrow books', p_member_id;
  end if;

  select bi.status, bi.copy_code, b.archived_at
    into v_copy_status, v_copy_code, v_book_archived_at
    from public.book_inventory bi
    join public.books b on b.id = bi.book_id
    where bi.id = p_book_copy_id
    for update of bi
    for share of b;

  if not found then
    raise exception 'Book copy % not found', p_book_copy_id;
  end if;

  if v_book_archived_at is not null then
    raise exception 'Copy % belongs to an archived book and cannot be issued', v_copy_code;
  end if;

  if v_copy_status is distinct from 'available' then
    raise exception 'Copy % is not available for issuing (status: %)', v_copy_code, v_copy_status;
  end if;

  begin
    insert into public.loans (book_copy_id, member_id, due_at, issued_by)
    values (p_book_copy_id, p_member_id, p_due_at, v_admin_id)
    returning id into v_loan_id;
  exception when unique_violation then
    raise exception 'Copy % already has an active loan', v_copy_code;
  end;

  insert into public.activity_logs (admin_id, action, table_name, record_id, new_data)
  values (
    v_admin_id,
    'issue_book',
    'loans',
    v_loan_id,
    jsonb_build_object(
      'book_copy_id', p_book_copy_id,
      'copy_code', v_copy_code,
      'member_id', p_member_id,
      'due_at', p_due_at
    )
  );

  return v_loan_id;
end;
$$;

create or replace function public.renew_loan(
  p_loan_id uuid,
  p_new_due_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_id uuid := public.current_member_id();
  v_loan record;
begin
  if not public.is_admin() or v_admin_id is null then
    raise exception 'Admin privileges required';
  end if;

  if p_loan_id is null then
    raise exception 'Loan ID is required';
  end if;

  if p_new_due_at is null then
    raise exception 'New due date is required';
  end if;

  if p_new_due_at <= now() then
    raise exception 'New due date must be in the future';
  end if;

  select l.id, l.due_at, l.returned_at
    into v_loan
    from public.loans l
    where l.id = p_loan_id
    for update;

  if not found then
    raise exception 'Loan % not found', p_loan_id;
  end if;

  if v_loan.returned_at is not null then
    raise exception 'Loan % has already been returned and cannot be renewed', p_loan_id;
  end if;

  if p_new_due_at is not distinct from v_loan.due_at then
    raise exception 'New due date must be different from the current due date';
  end if;

  update public.loans
    set due_at = p_new_due_at
    where id = p_loan_id;

  insert into public.activity_logs (admin_id, action, table_name, record_id, old_data, new_data)
  values (
    v_admin_id,
    'renew_loan',
    'loans',
    p_loan_id,
    jsonb_build_object('due_at', v_loan.due_at),
    jsonb_build_object('due_at', p_new_due_at)
  );
end;
$$;

create or replace function public.return_book(
  p_loan_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_id uuid := public.current_member_id();
  v_loan record;
  v_returned_at timestamptz := now();
begin
  if not public.is_admin() or v_admin_id is null then
    raise exception 'Admin privileges required';
  end if;

  if p_loan_id is null then
    raise exception 'Loan ID is required';
  end if;

  select l.id, l.book_copy_id, l.member_id, l.returned_at
    into v_loan
    from public.loans l
    where l.id = p_loan_id
    for update;

  if not found then
    raise exception 'Loan % not found', p_loan_id;
  end if;

  if v_loan.returned_at is not null then
    raise exception 'Loan % has already been returned', p_loan_id;
  end if;

  update public.loans
    set returned_at = v_returned_at,
        returned_by = v_admin_id
    where id = p_loan_id;

  insert into public.activity_logs (admin_id, action, table_name, record_id, new_data)
  values (
    v_admin_id,
    'return_book',
    'loans',
    p_loan_id,
    jsonb_build_object(
      'book_copy_id', v_loan.book_copy_id,
      'member_id', v_loan.member_id,
      'returned_at', v_returned_at
    )
  );
end;
$$;

revoke all on function public.issue_book(uuid, uuid, timestamptz) from public, anon;
grant execute on function public.issue_book(uuid, uuid, timestamptz) to authenticated;

revoke all on function public.renew_loan(uuid, timestamptz) from public, anon;
grant execute on function public.renew_loan(uuid, timestamptz) to authenticated;

revoke all on function public.return_book(uuid) from public, anon;
grant execute on function public.return_book(uuid) to authenticated;

-- Force all loan creation and lifecycle changes through the audited RPCs.
-- Keep the existing SELECT policy for members/admins; SECURITY DEFINER RPCs
-- perform the writes after checking public.is_admin().
drop policy if exists "Admins insert loans" on public.loans;
drop policy if exists "Admins update loans" on public.loans;
