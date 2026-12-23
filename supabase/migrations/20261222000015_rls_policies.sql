-- Row Level Security for every table, per docs/security.md. Three roles:
-- anon (public visitor), authenticated (could be member or admin -- the
-- policies below tell them apart via public.is_admin()/current_member_id()),
-- and nobody writes anywhere except through an explicit admin policy or a
-- SECURITY DEFINER trigger/function.
--
-- loan_history and activity_logs are deliberately append-only from the
-- client's point of view: they are written only by SECURITY DEFINER
-- triggers/functions (which bypass RLS as the function owner), so neither
-- table gets an insert/update/delete policy for any client role, admin
-- included -- this keeps the audit trail tamper-proof even from an admin
-- session.

-- ---------- categories / languages / authors / publishers ----------

alter table public.categories enable row level security;

create policy "Public reads active categories, admins read all"
  on public.categories for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

create policy "Admins manage categories"
  on public.categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

alter table public.languages enable row level security;

create policy "Public reads active languages, admins read all"
  on public.languages for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

create policy "Admins manage languages"
  on public.languages for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

alter table public.authors enable row level security;

create policy "Public reads authors"
  on public.authors for select
  to anon, authenticated
  using (true);

create policy "Admins manage authors"
  on public.authors for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

alter table public.publishers enable row level security;

create policy "Public reads publishers"
  on public.publishers for select
  to anon, authenticated
  using (true);

create policy "Admins manage publishers"
  on public.publishers for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- books / book_authors ----------

alter table public.books enable row level security;

create policy "Public reads non-archived books, admins read all"
  on public.books for select
  to anon, authenticated
  using (archived_at is null or public.is_admin());

create policy "Admins manage books"
  on public.books for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

alter table public.book_authors enable row level security;

create policy "Public reads book-author links"
  on public.book_authors for select
  to anon, authenticated
  using (true);

create policy "Admins manage book-author links"
  on public.book_authors for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- book_inventory ----------
-- No public or member select policy at all: raw copy codes/status would
-- indirectly leak borrower activity. The public gets only the aggregated
-- counts in book_catalog_public.

alter table public.book_inventory enable row level security;

create policy "Admins manage inventory"
  on public.book_inventory for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- members ----------
-- Members can read (never write) their own row; admins read/write all.

alter table public.members enable row level security;

create policy "Members read own profile, admins read all"
  on public.members for select
  to authenticated
  using (auth_user_id = auth.uid() or public.is_admin());

create policy "Admins manage members"
  on public.members for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- member_pledge_history ----------
-- Operational table admins actively write to (not a pure audit trail), so
-- admins get full read/write here, unlike loan_history/activity_logs below.

alter table public.member_pledge_history enable row level security;

create policy "Members read own pledge history, admins read all"
  on public.member_pledge_history for select
  to authenticated
  using (member_id = public.current_member_id() or public.is_admin());

create policy "Admins manage pledge history"
  on public.member_pledge_history for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- loans ----------

alter table public.loans enable row level security;

create policy "Members read own loans, admins read all"
  on public.loans for select
  to authenticated
  using (member_id = public.current_member_id() or public.is_admin());

create policy "Admins manage loans"
  on public.loans for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- loan_history (append-only, system-written) ----------

alter table public.loan_history enable row level security;

create policy "Members read own loan history, admins read all"
  on public.loan_history for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.loans l
      where l.id = loan_history.loan_id
        and l.member_id = public.current_member_id()
    )
  );

-- No insert/update/delete policy for any role -- rows are only ever
-- written by the log_loan_event() SECURITY DEFINER trigger.

-- ---------- donations ----------

alter table public.donations enable row level security;

create policy "Members read own donations, admins read all"
  on public.donations for select
  to authenticated
  using (member_id = public.current_member_id() or public.is_admin());

create policy "Admins manage donations"
  on public.donations for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- notices ----------

alter table public.notices enable row level security;

create policy "Public reads published notices, admins read all"
  on public.notices for select
  to anon, authenticated
  using (published = true or public.is_admin());

create policy "Admins manage notices"
  on public.notices for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- blood_donors ----------
-- The raw table stays private (own row / admin only); the public/member
-- directories are the views from the previous migration.

alter table public.blood_donors enable row level security;

create policy "Members read own blood donor row, admins read all"
  on public.blood_donors for select
  to authenticated
  using (member_id = public.current_member_id() or public.is_admin());

create policy "Admins manage blood donors"
  on public.blood_donors for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- activity_logs (append-only, system-written) ----------

alter table public.activity_logs enable row level security;

create policy "Admins read activity logs"
  on public.activity_logs for select
  to authenticated
  using (public.is_admin());

-- No insert/update/delete policy for any role, admin included -- future
-- admin-action RPC functions (Phase 3+) write here as SECURITY DEFINER,
-- the same way the loan triggers write loan_history.
