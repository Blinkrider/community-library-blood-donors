-- Loans (Part 7, borrowing workflow in Part 3.3) and loan_history (renewal
-- audit trail). Two things are enforced here at the database level, not just
-- in the UI, per Part 6: a copy can never have two active loans at once, and
-- a damaged/lost/already-issued copy can never be issued.

create table public.loans (
  id uuid primary key default gen_random_uuid(),
  book_copy_id uuid not null references public.book_inventory(id) on delete restrict,
  member_id uuid not null references public.members(id) on delete restrict,
  issued_at timestamptz not null default now(),
  due_at timestamptz,
  returned_at timestamptz,
  issued_by uuid references public.members(id),
  returned_by uuid references public.members(id)
);

-- Hard guarantee against double-issuing a copy: only one loan per copy may
-- be "active" (not yet returned) at any time. This is a stronger guarantee
-- than anything a trigger alone can give under concurrent requests.
create unique index idx_loans_one_active_per_copy
  on public.loans(book_copy_id)
  where returned_at is null;

create index idx_loans_member_id on public.loans(member_id);
create index idx_loans_book_copy_id on public.loans(book_copy_id);
create index idx_loans_overdue_lookup on public.loans(due_at) where returned_at is null;

create table public.loan_history (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.loans(id) on delete cascade,
  event_type text not null check (event_type in ('issued', 'renewed', 'returned')),
  old_due_at timestamptz,
  new_due_at timestamptz,
  changed_by uuid references public.members(id),
  created_at timestamptz not null default now()
);

create index idx_loan_history_loan_id on public.loan_history(loan_id);

-- Keeps book_inventory.status in sync with the loan lifecycle, and refuses
-- to issue a copy that isn't actually available (damaged/lost/maintenance/
-- already on loan), and refuses to "return" an already-closed loan.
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
    if old.returned_at is not null and new.returned_at is distinct from old.returned_at then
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

create trigger trg_sync_inventory_status
  before insert or update on public.loans
  for each row execute function public.sync_inventory_status();

-- Records every issue/renewal/return as a loan_history row automatically,
-- so the audit trail can never be forgotten by application code.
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
      values (new.id, 'renewed', old.due_at, new.due_at, coalesce(new.returned_by, new.issued_by));
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_log_loan_event
  after insert or update on public.loans
  for each row execute function public.log_loan_event();
