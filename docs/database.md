# Database

Status: Phase 2 complete and verified against real local Supabase
(Postgres 17 + PostgREST). All 19 migrations under `supabase/migrations/`
implement the full schema, and `supabase/seed.sql` has realistic local dev
data. TypeScript types are generated into `src/types/database.ts` and wired
into `src/lib/supabase.ts`. No *hosted* Supabase project exists yet --
that's a one-time setup step you do when deploying (see "Applying this to
a real Supabase project" below).

## Tables

| Table | Purpose |
|---|---|
| `members` | library members; `auth_user_id` links to `auth.users` |
| `books` | one row per title (not per physical copy) |
| `authors` / `publishers` / `categories` / `languages` | normalized catalog lookups, all admin-editable |
| `book_authors` | join table -- a book can have multiple authors |
| `book_inventory` | one row per physical copy; `status` is `available` / `issued` / `damaged` / `lost` / `under_maintenance` |
| `loans` | borrow records; at most one *active* (`returned_at is null`) loan per copy, enforced by a partial unique index |
| `loan_history` | auto-logged issue/renew/return audit trail -- append-only, system-written only |
| `donations` | one row per member per month/year (unique constraint; re-entry is an upsert) |
| `member_pledge_history` | history of a member's monthly pledge amount over time |
| `notices` | library/dawah-center announcements |
| `blood_donors` | opt-in donor directory, linked to `member_id` |
| `activity_logs` | admin action audit trail -- append-only, never stores secrets |

## Status values (standardized, lowercase snake_case)

`book_inventory.status`: `available`, `issued`, `damaged`, `lost`,
`under_maintenance`. `loans.event_type` (in `loan_history`): `issued`,
`renewed`, `returned`. `donations.status`: `paid`, `unpaid`, `partial`.

## Business rules enforced in the database, not just the UI

- A copy can never have two active loans at once (partial unique index
  on `loans(book_copy_id) where returned_at is null`).
- A copy that is `damaged`/`lost`/`under_maintenance`/already `issued`
  cannot be issued -- the `sync_inventory_status()` trigger raises an
  exception instead of silently allowing it.
- A copy belonging to an archived book (`books.archived_at` set) cannot be
  issued either, even if the copy row itself still says `available`.
- A loan that has already been returned cannot be "returned" again or have
  its `due_at`, `returned_at`, or `returned_by` changed -- the same trigger
  blocks it (`000016`, `000017`).
- Loan identity and issue fields (`book_copy_id`, `member_id`,
  `issued_at`, `issued_by`) cannot be changed after creation, and
  `returned_by` cannot be set while a loan is still active (`000017`).
- Renewals attribute `loan_history.changed_by` to the currently logged-in
  admin (`public.current_member_id()`), not the original issuer (`000016`).
- Client-side `DELETE` is blocked (both at the grant layer and via RLS) on
  `members`, `loans`, `donations`, and `member_pledge_history` (`000016`,
  `000018`, `000019`).
- `members.phone` must follow canonical Bangladesh format (`880` followed
  by 10 digits, `members_phone_format_check`), and `blood_group` on both
  `members` and `blood_donors` must be one of the 8 standard blood groups
  (`000019`).
- Both blood donor views (`blood_donor_directory_public` and
  `blood_donor_directory_member`) filter `m.is_active = true`, so
  deactivated members drop out of both directories automatically (`000019`).
- Issuing, renewing, and returning a loan are each logged to
  `loan_history` automatically (`log_loan_event()` trigger) -- the audit
  trail can't be forgotten by application code, and can't be written to
  directly by any client (see security.md).
- `donations` has a unique `(member_id, year, month)` constraint, so a
  second entry for the same month is an upsert (`on conflict ... do
  update`), never a duplicate row.
- Amounts/years/months/status values are constrained with `check`
  clauses (e.g. `donations.amount >= 0`, `donations.month between 1 and
  12`).

## Computed values (views, not stored columns)

- `book_catalog_public` -- the public-safe aggregate per book: total
  copies, available copies, plus the catalog fields from Part 5.2. Never
  exposes individual copies, their status, or any borrower identity.
- `blood_donor_directory_public` -- name + blood group + availability for
  consenting donors (readable by anyone).
- `blood_donor_directory_member` -- the same, plus phone number (readable
  only by authenticated members/admins).
- `is_overdue` is **not** a stored column or a view -- it's computed in the
  query (`returned_at is null and due_at < now()`) directly against the
  RLS-protected `loans` table, so a member's or admin's own RLS-filtered
  rows are what gets the overdue check, with no separate object to keep in
  sync.

## Auth identifier: phone + password

Supabase Auth's built-in phone provider requires an SMS/OTP gateway, which
this project explicitly doesn't want (Part 7.2: phone + password, no SMS
cost). The plan is to use Supabase's normal email+password auth under the
hood, with a synthetic internal address derived from the member's phone
(e.g. a normalized `8801XXXXXXXXX` number mapped to
`8801XXXXXXXXX@members.internal`), so the UI only ever asks for "phone +
password" and the member never sees or needs a real email address. This
needs: (1) a phone-normalization rule applied consistently wherever a
phone number is entered or looked up, and (2) the actual sign-in/sign-up
code, which is Phase 3's job, not Phase 2's -- noted here so the schema
decision (`members.phone` as the single source of truth, `auth_user_id` as
the link) is already compatible with it.

## Applying this to a real Supabase project

1. Create a project at supabase.com (or run `supabase start` locally with
   the Supabase CLI).
2. Link this repo to it: `supabase link --project-ref <your-ref>`.
3. Apply the migrations: `supabase db push` (hosted) or `supabase db
   reset` (local -- this also runs `seed.sql`).
4. Fill in `.env.local` with that project's URL and anon key (see
   `README.md`).

## What was verified (in this environment, against Postgres 16 directly)

Not against a real Supabase project (no CLI/account available here) -- but
against plain Postgres 16 with a minimal `auth.users`/`auth.uid()` stub
matching Supabase's real implementation, which exercises the same
migrations, triggers, constraints, and RLS policies:

- All 15 migrations apply cleanly in order, and again from a clean
  database together with `seed.sql`.
- Issuing a damaged copy, double-issuing the same copy, returning an
  already-returned loan, and issuing a copy of an archived book all fail
  with a clear error, as intended.
- A normal issue -> renew -> return cycle correctly flips
  `book_inventory.status` and logs all three `loan_history` events.
- Duplicate phone numbers, duplicate copy codes, out-of-range donation
  months, and negative donation amounts are all rejected.
- The donation upsert (`on conflict (member_id, year, month) do update`)
  correctly replaces rather than duplicates a month's entry.
- RLS, tested as `anon`, a regular member, and an admin: `anon` sees the
  public catalog view, published notices, and the public (no-phone) blood
  donor view, but zero rows from `members`/`loans`/`donations` and a
  **permission error** (not just zero rows) from
  `blood_donor_directory_member`; a member sees only their own member row,
  loans, and donations, and cannot write to any of them; an admin sees and
  can manage everything, but still cannot insert directly into
  `loan_history` or `activity_logs` (system/trigger-only, by design).
- One real bug was caught and fixed during this testing: an early draft
  granted `anon` blanket `SELECT` on "all tables in schema public", which
  in Postgres also covers views -- that would have let anonymous visitors
  read `blood_donor_directory_member` (which includes phone numbers)
  alongside the genuinely public views. Fixed by granting `anon` access to
  an explicit allowlist of tables instead of a blanket grant (see
  `supabase/migrations/20261222000014_table_grants.sql`).

Still not verified: this hasn't run against an actual hosted/local
Supabase project (only a plain Postgres instance with a stub), so
Supabase-specific behavior (PostgREST's exact request-scoped `auth.uid()`,
Studio UI, real Auth sign-up flow) is unverified until you run it there.

## Follow-up hardening migrations (000016-000019)

- **000016 (`phase2_safety_fixes`):** Blocks editing `due_at` or
  `returned_at` on a returned loan, attributes renewals to the currently
  authenticated admin (`public.current_member_id()`), and removes admin
  `DELETE` policies on `members`, `loans`, and `donations`.
- **000017 (`phase2_integrity_hardening`):** Blocks changing loan identity
  and issue fields (`book_copy_id`, `member_id`, `issued_at`,
  `issued_by`), blocks setting `returned_by` while a loan is still active
  or changing it after return, and removes admin `DELETE` on
  `member_pledge_history`.
- **000018 (`revoke_default_grants`):** Fixes a critical privacy bug found
  when testing against real local Supabase: Supabase's default
  `auto_expose_new_tables` behavior had granted `anon` broad privileges on
  all `public` tables and views regardless of migration `000014`'s
  allowlist, allowing unauthenticated API requests to read
  `blood_donor_directory_member` (phone numbers). Revokes all `anon`
  grants on `public` tables/views (and alters default privileges so future
  objects stay private), re-grants `SELECT` only on the public allowlist,
  and tightens `authenticated` grants (no `TRUNCATE`/`TRIGGER`/`REFERENCES`,
  read-only on views and audit tables, no `DELETE` on `members`, `loans`,
  `donations`, or `member_pledge_history`).
- **000019 (`phase2_final_hardening`):** Adds `members_phone_format_check`
  (`^880[0-9]{10}$`), adds `blood_group` CHECK constraints (the 8 standard
  blood groups) on `members` and `blood_donors`, and replaces both blood
  donor directory views to exclude deactivated members (`m.is_active = true`).

## Verified against real local Supabase (2026-12-23)

All 19 migrations and `seed.sql` were applied via `supabase db reset` on
local Supabase (Postgres 17 + PostgREST), with `"auto_expose_new_tables": false`
set in `supabase/config.jsonc`:

- **Seed counts:** All 15 tables and 3 views populated as expected.
- **Constraints & triggers (rolled-back SQL suite):** Duplicate phone,
  duplicate copy code, month `13`, negative amount, donation upsert,
  damaged copy issue, double-issue, archived-book issue, loan identity
  mutations, `returned_by` while active, full issue -> renew (attributed to
  second admin via `current_member_id()`) -> return cycle, and returned
  loan immutability (`due_at`, `returned_at`, `returned_by`) all passed.
- **000019 checks (rolled-back SQL file):** Invalid phone `'017xxxxxxxx'`
  rejected by `members_phone_format_check`; invalid blood group `'Z+'`
  rejected by `members_blood_group_check`; setting `is_active = false` on
  seeded donor `8801700000002` removed them from both
  `blood_donor_directory_public` and `blood_donor_directory_member` (and
  reactivating restored them to both); admin `DELETE` on
  `member_pledge_history` rejected with `permission denied`.
- **Anonymous PostgREST API checks:** `book_catalog_public`,
  `blood_donor_directory_public`, `notices`, `books`, and `categories`
  returned `HTTP 200`; `blood_donor_directory_member`, `members`, `loans`,
  `donations`, `member_pledge_history`, `book_inventory`, `loan_history`,
  and `activity_logs` all returned `HTTP 401` (re-verified on both blood
  donor views **after** `000019` ran `create or replace view`).
- **RLS (member & admin):** Member sees only own records plus
  `blood_donor_directory_member`, sees 0 rows in `activity_logs` and
  `book_inventory`, and cannot write; admin sees all rows and is blocked
  from deleting `members`/`loans`/`donations`/`member_pledge_history` or
  writing `loan_history`/`activity_logs`.

Still to verify later: hosted Supabase deployment (`supabase db push` +
real Auth sign-in/sign-up flow in Phase 3).

