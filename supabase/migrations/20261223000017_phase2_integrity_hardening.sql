-- Prevent edits to loan identity fields and keep pledge history append-only
-- with respect to deletion. A return may set returned_at/returned_by once;
-- renewals may change due_at while the loan is active.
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
      raise exception 'Copy % is not available for issuing (status: %)', new.book_copy_id, copy_status;
    end if;
    if copy_book_archived_at is not null then
      raise exception 'Copy % belongs to an archived book and cannot be issued', new.book_copy_id;
    end if;
    update public.book_inventory set status = 'issued' where id = new.book_copy_id;

  elsif TG_OP = 'UPDATE' then
    if new.book_copy_id is distinct from old.book_copy_id
      or new.member_id is distinct from old.member_id
      or new.issued_at is distinct from old.issued_at
      or new.issued_by is distinct from old.issued_by then
      raise exception 'Loan identity and issue fields cannot be changed';
    end if;
    if old.returned_at is not null and (
      new.returned_at is distinct from old.returned_at
      or new.due_at is distinct from old.due_at
      or new.returned_by is distinct from old.returned_by
    ) then
      raise exception 'Loan % has already been returned and cannot be modified', old.id;
    end if;
    if old.returned_at is null and new.returned_at is null
      and new.returned_by is distinct from old.returned_by then
      raise exception 'returned_by can only be set when returning a loan';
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

drop policy "Admins manage pledge history" on public.member_pledge_history;
create policy "Admins insert pledge history" on public.member_pledge_history
  for insert to authenticated with check (public.is_admin());
create policy "Admins update pledge history" on public.member_pledge_history
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
