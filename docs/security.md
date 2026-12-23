# Security

Status: Phase 2 complete and verified against real local Supabase
(Postgres 17 + PostgREST). All 19 migrations are applied, grants and RLS
are verified across `anon`, `member`, and `admin`, and the anonymous donor
phone-number leak found during local Supabase testing is fixed. See
`database.md` for full verification details.

## Credentials

- Frontend code (`src/`) uses only `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_ANON_KEY` (see `src/lib/supabase.ts`, `.env.example`).
- The Supabase **service-role key** is never used in any migration here
  and must never be imported into `src/` or committed anywhere. Anything
  that needs it (admin-created accounts, password resets -- see "Admin
  provisioning" below) belongs in a Supabase Edge Function, in Phase 3+.
- `.env.local` is git-ignored (`*.local` in `.gitignore`); only
  `.env.example` (placeholder values) is committed.

## How access is actually enforced (two layers)

Postgres checks two things for every query, in order:

1. **Table-level grants** (`000014_table_grants.sql` +
   `000018_revoke_default_grants.sql`) -- does this *role*
   (`anon`/`authenticated`) have permission on this table or view at all?
   When tested against real local Supabase, Supabase's default
   `auto_expose_new_tables` behavior automatically granted broad
   privileges on every new `public` table and view to `anon`, allowing
   anonymous API requests to read `blood_donor_directory_member` (member
   phone numbers) even though migration `000014` never granted it.
   Migration `000018` fixes this by running `revoke all on all tables in
   schema public from anon`, altering default privileges so future objects
   stay private, and re-granting `SELECT` only on the 9 public
   tables/views (`categories`, `languages`, `authors`, `publishers`,
   `books`, `book_authors`, `notices`, `book_catalog_public`,
   `blood_donor_directory_public`). Local `supabase/config.jsonc` also
   sets `"auto_expose_new_tables": false`. For `authenticated`, `000018`
   strips `TRUNCATE`/`TRIGGER`/`REFERENCES`, limits views and audit tables
   (`loan_history`, `activity_logs`) to `SELECT` only, and strips
   `DELETE` on `members`, `loans`, `donations`, and
   `member_pledge_history`.
2. **Row Level Security policies** (`supabase/migrations/..._rls_policies.sql`)
   -- of the rows the role is allowed to touch at all, which specific rows
   does *this* request get to see or change? This is where
   "only your own loans", "only published notices", "admins see
   everything" are enforced.

Both layers matter: removing either one breaks access control, not just
narrows it.

## RLS policies, by role

**anon (public visitor)**
- Read: active categories/languages, all authors/publishers, non-archived
  books, book-author links, published notices -- directly on the tables
  (grant-allowlisted above).
- Read: `book_catalog_public` and `blood_donor_directory_public` (views,
  granted separately in the public-views migration).
- No access at all -- not even via RLS -- to `members`, `loans`,
  `donations`, `member_pledge_history`, `book_inventory`,
  `blood_donor_directory_member`, `loan_history`, or `activity_logs`: the
  table grant itself doesn't extend there, so these fail closed before RLS
  is even evaluated.

**member (authenticated, not admin)**
- Read-only: their own row in `members`, `loans`, `donations`,
  `member_pledge_history`, `blood_donors`, plus their own rows'
  `loan_history` (joined through their loans).
- Read: `blood_donor_directory_member` (includes phone numbers -- member
  login is required for that detail, per the original plan).
- Cannot write to anything -- not even their own profile. Admin creates
  accounts and makes all edits (Part 7.1/7.2); this is enforced by RLS, not
  just by hiding the UI.

**admin (authenticated, `members.is_admin = true` and `is_active = true`)**
- Full read/write on books, authors, publishers, categories, languages,
  book_authors, book_inventory, members, member_pledge_history, loans,
  donations, notices, blood_donors.
- Read-only on `loan_history` and `activity_logs` -- **even admins cannot
  insert/update/delete these directly.** Both are populated only by
  `SECURITY DEFINER` triggers/functions (which bypass RLS as the function
  owner), so the audit trail can't be edited or back-dated from an admin
  session, accidentally or otherwise. Admin-facing write actions (book
  issue/return/renew, password resets, etc.) go through these triggers (or
  future `SECURITY DEFINER` RPC functions in later phases), never a direct
  client-side `INSERT` into the log tables.

`is_admin()` and `current_member_id()` (the two helper functions every
policy above calls) are `SECURITY DEFINER` with a **locked, empty
`search_path`** and fully-qualified table names inside them -- this is
what lets a policy *on* `members` itself call `is_admin()` (which also
reads `members`) without infinite recursion, and the empty search_path
specifically guards against a search-path-injection attack redirecting
that internal lookup to an attacker-created table.

## Blood donor privacy (carried over from the original plan)

The v2.1 spec doesn't restate this nuance explicitly, but it doesn't
contradict it either, so it's implemented as before: blood group and name
are public for consenting donors (`blood_donor_directory_public`); the
phone number -- which lives on `members`, not `blood_donors` -- is only
ever shown to logged-in members/admins (`blood_donor_directory_member`).

## Still open (flagged, not yet built -- Phase 3+)

- **Admin account provisioning / password resets.** Creating a member's
  Supabase Auth account and resetting a password both need the
  service-role key, which must never run in the frontend. This needs a
  Supabase Edge Function that verifies the caller is an admin (via
  `is_admin()`), then uses the service-role key server-side. Not built in
  Phase 2 because it's an application workflow, not a schema concern.
- **Login rate limiting / lockout** after repeated failed attempts --
  Supabase Auth has some of this built in; confirm it's sufficient or add
  a custom check in Phase 3.
- **`activity_logs` population.** The table and its read-only RLS exist;
  nothing writes to it yet. Phase 3+ admin-action functions should insert
  here as `SECURITY DEFINER`, the same pattern as the loan triggers.

## Follow-up hardening (000016-000019)

- **000016 (`phase2_safety_fixes`):** Blocks editing `due_at`/`returned_at`
  on returned loans, attributes renewals to `public.current_member_id()`,
  and removes admin `DELETE` policies on `members`, `loans`, and
  `donations`.
- **000017 (`phase2_integrity_hardening`):** Blocks editing loan identity
  and issue fields (`book_copy_id`, `member_id`, `issued_at`,
  `issued_by`), blocks setting `returned_by` while a loan is still active
  or changing it after return, and removes admin `DELETE` policy on
  `member_pledge_history`.
- **000018 (`revoke_default_grants`):** Closes the Supabase default
  auto-exposure leak by revoking all `anon` grants (plus future defaults)
  and re-granting `SELECT` only on the public allowlist; hardens
  `authenticated` grants by removing maintenance privileges, write grants
  on views/audit tables, and `DELETE` grants on `members`, `loans`,
  `donations`, and `member_pledge_history`.
- **000019 (`phase2_final_hardening`):** Enforces canonical Bangladesh
  phone format (`^880[0-9]{10}$`), valid blood groups (the 8 standard
  groups) on `members` and `blood_donors`, and `m.is_active = true` on
  both blood donor directory views.

Verified on local Supabase (2026-12-23): anonymous API requests to
`blood_donor_directory_member`, `members`, `loans`, `donations`,
`member_pledge_history`, `book_inventory`, `loan_history`, and
`activity_logs` all return `HTTP 401` (including after `000019` replaced
both blood donor views); deactivated donors disappear from both donor
views; admin `DELETE` on `member_pledge_history` fails with
`permission denied`. Hosted Supabase verification remains pending until
a cloud project is created.


## Anonymous grant hardening (migration 000018)

Migration 000018 revokes all existing anonymous grants in public, then grants SELECT only on the public lookup/catalog/notice objects and the public catalog and consenting donor views. It also removes elevated table privileges from authenticated clients and blocks direct writes to views and audit tables. supabase/config.jsonc sets uto_expose_new_tables to false for local development. Local API verification confirmed public views are readable and the member donor view, members, and loans are denied to anonymous requests. Hosted deployment still requires verification.

