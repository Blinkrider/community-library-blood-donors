-- Phase 2 review fixes: keep historical rows, reject edits after return,
-- and attribute renewals to the authenticated admin performing them.

create or replace function public.sync_inventory_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  copy_status text;
  copy_book_archived_at timestamptz;
begin
  if TG_OP = 'INSERT' then
    select bi.status, b.archived_at
      into copy_status, copy_book_archived_at
      from public.book_inventory bi
      join public.books b on b.id = bi.book_id
      where bi.id = new.book_copy_id
      for update of bi;

    if copy_status is distinct from 'available' then
      raise exception 'Copy % is not available for issuing (status: %)',
        new.book_copy_id, copy_status;
    end if;

    if copy_book_archived_at is not null then
      raise exception 'Copy % belongs to an archived book and cannot be issued',
        new.book_copy_id;
    end if;

    update public.book_inventory set status = 'issued' where id = new.book_copy_id;

  elsif TG_OP = 'UPDATE' then
    if old.returned_at is not null and (
      new.returned_at is distinct from old.returned_at
      or new.due_at is distinct from old.due_at
    ) then
      raise exception 'Loan % has already been returned and cannot be modified', old.id;
    end if;

    if new.returned_at is not null and old.returned_at is null then
      update public.book_inventory
        set status = 'available'
        where id = new.book_copy_id and status = 'issued';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.log_loan_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if TG_OP = 'INSERT' then
    insert into public.loan_history(loan_id, event_type, old_due_at, new_due_at, changed_by)
    values (new.id, 'issued', null, new.due_at, new.issued_by);

  elsif TG_OP = 'UPDATE' then
    if new.returned_at is not null and old.returned_at is null then
      insert into public.loan_history(loan_id, event_type, old_due_at, new_due_at, changed_by)
      values (new.id, 'returned', old.due_at, new.due_at, new.returned_by);
    elsif new.due_at is distinct from old.due_at then
      insert into public.loan_history(loan_id, event_type, old_due_at, new_due_at, changed_by)
      values (new.id, 'renewed', old.due_at, new.due_at, public.current_member_id());
    end if;
  end if;

  return new;
end;
$$;

-- Replace broad admin FOR ALL policies with explicit write policies. Existing
-- SELECT policies already include admins; these policies prohibit DELETE.
drop policy "Admins manage members" on public.members;
create policy "Admins insert members" on public.members for insert to authenticated
  with check (public.is_admin());
create policy "Admins update members" on public.members for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy "Admins manage loans" on public.loans;
create policy "Admins insert loans" on public.loans for insert to authenticated
  with check (public.is_admin());
create policy "Admins update loans" on public.loans for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy "Admins manage donations" on public.donations;
create policy "Admins insert donations" on public.donations for insert to authenticated
  with check (public.is_admin());
create policy "Admins update donations" on public.donations for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
