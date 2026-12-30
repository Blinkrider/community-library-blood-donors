# Progress

**Current phase:** Phase 6 (Member Management) complete across Steps 1-4
(list/search/filter, public signup disabled, inactive-member RLS
hardening, create-member form, admin nav, edit profile + pledge history,
password reset, deactivate/reactivate with unreturned-book warning and
self-block). Loan RPC migration `000023` is applied and verified on local
Supabase (uncommitted, along with regenerated `src/types/database.ts`).
Phase 7 UI has not started.

## Completed tasks (Phase 2)

- 15 ordered SQL migrations under `supabase/migrations/`, covering:
  extensions (pgcrypto, pg_trgm), a shared `set_updated_at()` trigger,
  lookup tables (categories/languages/authors/publishers) with trigram
  search indexes, books + book_authors, book_inventory, members,
  member_pledge_history, loans + loan_history (with the issue/return/renew
  triggers and the anti-double-issue unique index), donations, notices +
  blood_donors, activity_logs, the `is_admin()`/`current_member_id()`
  helper functions, three public-facing views
  (`book_catalog_public`, `blood_donor_directory_public`,
  `blood_donor_directory_member`), table-level grants, and RLS policies on
  every table.
- `supabase/seed.sql` -- realistic Bengali/English sample data (3
  categories' worth of lookups, 3 books with 6 copies across 3 statuses, 3
  members including 1 admin, 1 active loan, 1 donation, 1 published
  notice, 1 consenting blood donor).
- `docs/database.md` and `docs/security.md` rewritten to describe the
  actual schema/policies instead of the Phase 1 plan.
- Two small Phase 1 fixes made along the way: `Header.tsx`'s Home
  `NavLink` was missing `end`, so it stayed highlighted on every route
  (fixed); `book_inventory.status`'s "maintenance" value renamed to
  `under_maintenance` for clarity.

## Decisions made in Phase 2 (flagged for your review, not yet reversible without a migration)

- **Auth identifier:** phone + password via Supabase's normal email+password
  auth, using a synthetic internal address derived from the normalized
  phone number (not Supabase's native phone/OTP provider, which would cost
  SMS fees the project doesn't want). Schema-compatible; the actual sign-in
  code is Phase 3.
- **Donations:** one row per `(member_id, year, month)` -- confirmed as a
  unique constraint; a second entry for the same month is an upsert.
- **Blood donor privacy:** name + blood group public for consenting
  donors; phone number shown only to logged-in members/admins (two
  separate views).
- **`loan_history` and `activity_logs` are append-only even for admins** --
  no client-side insert/update/delete policy for any role; both are
  populated only by `SECURITY DEFINER` triggers/functions.
- **Phase 2 stayed schema-only:** full business-workflow RPC functions
  (`issue_book`, `return_book`, `renew_loan` as single atomic calls that
  also write `activity_logs`) were intentionally left for Phase 7
  (Borrowing and Return Management), since the spec's own phase list puts
  "implement the complete book lending workflow" there. What Phase 2 does
  guarantee at the database level already: a copy can't be double-issued,
  issued while damaged/lost/archived, or returned twice -- see
  `database.md`.

## Pending tasks (future phases, not started)

- Phase 4 onward: dynamic catalog UI, inventory UI, member management UI
  (wiring the `create-member` and `reset-member-password` Edge Functions
  into `/admin/members`), borrowing/return UI (+ atomic RPC functions),
  member dashboard content, donation UI, public site content, admin
  dashboard/reports, data migration from the Google Sheets system, broader
  QA, deployment.

## Known issues / things to double check

- These migrations have been tested against plain Postgres 16 with a
  minimal `auth.users`/`auth.uid()` stub (see `database.md`), not against
  an actual Supabase project -- run `supabase db reset` locally or
  `supabase db push` against a real project and re-verify before trusting
  this in anything but local dev.
- `src/lib/supabase.ts` still throws at import time if the env vars are
  missing, which would crash the whole app rather than showing a friendly
  error -- flagged for Phase 3 once there's error-boundary infrastructure
  to pair it with.
- Repo housekeeping noted by a separate review (git not yet initialized,
  a stray root-level `package-lock.json` outside `library-webapp/`) is
  local-machine state this chat session can't see or fix directly --
  worth cleaning up wherever you're running the project locally.

## Database changes

All 15 migrations above are new (no prior schema existed). See
`database.md` for the full table list and the business rules each
migration enforces.

## Tests performed

Against a scratch Postgres 16 database with a Supabase-compatible
`auth.users`/`auth.uid()` stub (detailed results in `database.md`):
- All 15 migrations apply cleanly, in order, from a clean database.
- `seed.sql` applies cleanly after the migrations (two bugs were caught
  and fixed here: a copy pre-marked `issued` conflicting with the loan
  insert that was also supposed to issue it, and a swapped phone/address
  pair in one `INSERT`).
- 13 constraint/trigger scenarios (double-issue, damaged-copy issue,
  double-return, archived-book issue, duplicate phone, duplicate copy
  code, donation upsert, out-of-range month, negative amount, etc.) --
  all behaved as intended.
- RLS exercised as `anon`, a regular member, and an admin -- one real bug
  found and fixed (an overly broad `anon` grant that leaked the
  member-only blood donor view); re-verified clean afterward.
- Frontend: `npm run build` and `npx oxlint` both still pass after the
  Header fix.

## Next recommended action

Review the decisions above (especially the auth-identifier approach and
the Phase 2/7 scoping split), then approve starting Phase 3:
Authentication and Authorization.

---

## Phase 2 completion report

```
PHASE: 2 -- Database Development
STATUS: Complete, awaiting review

COMPLETED:
1. 15 SQL migrations: extensions, utility trigger, lookup tables, books,
   book_inventory, members, member_pledge_history, loans + loan_history +
   issue/return/renew triggers, donations, notices + blood_donors,
   activity_logs, auth helper functions, public views, table grants,
   RLS policies
2. supabase/seed.sql with realistic sample data
3. docs/database.md and docs/security.md rewritten to match the real schema
4. Two small Phase 1 fixes (NavLink `end` prop, status value naming)

FILES CREATED:
1. supabase/migrations/20261222000001_extensions.sql
2. supabase/migrations/20261222000002_utility_functions.sql
3. supabase/migrations/20261222000003_lookup_tables.sql
4. supabase/migrations/20261222000004_books.sql
5. supabase/migrations/20261222000005_book_inventory.sql
6. supabase/migrations/20261222000006_members.sql
7. supabase/migrations/20261222000007_member_pledge_history.sql
8. supabase/migrations/20261222000008_loans.sql
9. supabase/migrations/20261222000009_donations.sql
10. supabase/migrations/20261222000010_notices_and_blood_donors.sql
11. supabase/migrations/20261222000011_activity_logs.sql
12. supabase/migrations/20261222000012_auth_helpers.sql
13. supabase/migrations/20261222000013_public_views.sql
14. supabase/migrations/20261222000014_table_grants.sql
15. supabase/migrations/20261222000015_rls_policies.sql
16. supabase/seed.sql

FILES MODIFIED:
1. docs/database.md, docs/security.md, docs/progress.md (this file)
2. src/components/layout/Header.tsx (NavLink `end` prop fix)

DATABASE CHANGES:
All 15 migrations above -- full schema, triggers, views, grants, RLS

TESTS PERFORMED:
Full migration + seed run against Postgres 16 (clean, twice, after fixes)
13 constraint/trigger scenarios (see database.md for the list)
RLS as anon / member / admin (one bug found and fixed)
npm run build + npx oxlint (frontend still clean)

KNOWN ISSUES:
Not yet run against an actual Supabase project/CLI, only plain Postgres
supabase.ts still fails hard (by design) if env vars are missing
Root-level repo housekeeping (git init, stray package-lock.json) is
  local-machine state outside this session's reach

NEXT PHASE: 3 -- Authentication and Authorization

WAITING FOR APPROVAL: YES
```

## Follow-up hardening & local Supabase verification (2026-12-23)

Four follow-up migrations (`000016`-`000019`) were added and verified
against the real local Supabase stack (Postgres 17 + PostgREST), not just
plain Postgres:

- **`20261223000016_phase2_safety_fixes.sql`:** Blocks editing `due_at`
  or `returned_at` on returned loans, fixes renewal `changed_by`
  attribution to use `public.current_member_id()`, and removes admin
  `DELETE` policies on `members`, `loans`, and `donations`.
- **`20261223000017_phase2_integrity_hardening.sql`:** Blocks changing
  loan identity/issue fields (`book_copy_id`, `member_id`, `issued_at`,
  `issued_by`), blocks setting `returned_by` while a loan is still active
  or changing it after return, and removes admin `DELETE` policy on
  `member_pledge_history`.
- **`20261223000018_revoke_default_grants.sql`:** Fixes a critical
  privacy bug caught on real local Supabase: Supabase's
  `auto_expose_new_tables` default granted `anon` broad privileges across
  `public` tables/views regardless of `000014`'s allowlist, exposing
  `blood_donor_directory_member` phone numbers over the API. Fixed with
  explicit `REVOKE ALL` + default-privilege revoke + `SELECT`-only
  allowlist re-grant for `anon` (and tightened `authenticated` grants to
  drop `TRUNCATE`/`TRIGGER`/`REFERENCES`, write grants on views/audit
  tables, and `DELETE` on `members`, `loans`, `donations`,
  `member_pledge_history`). `supabase/config.jsonc` also sets
  `"auto_expose_new_tables": false`.
- **`20261223000019_phase2_final_hardening.sql`:** Adds a canonical
  Bangladesh phone-format CHECK (`^880[0-9]{10}$`), blood-group CHECK
  constraints (the 8 standard groups) on `members` and `blood_donors`,
  and an `is_active = true` filter on both blood donor views.

### Verification results (all passed on local Supabase, 2026-12-23)

- All 19 migrations and `seed.sql` applied cleanly on local Supabase.
- Constraint/trigger suite (rolled-back transactions): duplicate phone,
  duplicate copy code, month `13`, negative donation, donation upsert,
  damaged copy issue, double-issue, archived-book issue, loan identity
  mutations, `returned_by` while active, issue -> renew (attributed to
  second admin via `current_member_id()`) -> return cycle, and returned
  loan immutability (`due_at`, `returned_at`, `returned_by`) all passed.
- `000019` verification SQL file (rolled back, scratch file deleted):
  invalid phone `'017xxxxxxxx'` rejected (`members_phone_format_check`),
  invalid blood group `'Z+'` rejected (`members_blood_group_check`),
  deactivating seeded donor `8801700000002` removed them from both blood
  donor views (and reactivating restored them), and admin `DELETE` on
  `member_pledge_history` rejected (`permission denied`).
- Anonymous PostgREST API checks: public catalog, public donor view,
  notices, books, and categories returned `HTTP 200`;
  `blood_donor_directory_member`, `members`, `loans`, `donations`,
  `member_pledge_history`, `book_inventory`, `loan_history`, and
  `activity_logs` all returned `HTTP 401` (re-confirmed on both blood
  donor views **after** `000019` replaced them).

### Phase 2 housekeeping completed (2026-12-23)

- Removed stray root-level `package-lock.json` outside `library-webapp/`.
- Added `supabase/.temp/` and `supabase/.branches/` to `.gitignore` so
  local CLI runtime state/secrets are never committed.
- Generated typed Supabase definitions into `src/types/database.ts` and
  updated `src/lib/supabase.ts` to use `createClient<Database>(...)`.
- Initialized Git inside `library-webapp/` and created the initial
  Phase 1 + Phase 2 baseline commit before starting Phase 3.

### Status

Phase 2 is **complete and verified against real local Supabase**. Hosted
Supabase deployment has not been created or verified yet. Next step:
**Phase 3 — Authentication and Authorization**.


## Migration 000018 verification

Added 20261223000018_revoke_default_grants.sql and disabled local automatic API exposure. Local Supabase reset applied all 18 migrations and loaded seed.sql. Anonymous API checks: public catalog and public donor views returned HTTP 200; member donor view, members, and loans returned HTTP 401. Hosted Supabase is not configured or verified. Phase 3 can begin against the verified local foundation; deploy only after hosted verification.


---

## Phase 3 completion report

```
PHASE: 3 -- Authentication and Authorization
STATUS: Complete, awaiting review

COMPLETED:
1. Phone normalization & synthetic email helper (`src/utils/phone.ts`)
   matching `members_phone_format_check` (`880` + 10 digits) and mapping
   to `<phone>@members.internal`
2. AuthContext/AuthProvider & `useAuth()` hook (`src/features/auth/`)
   tracking Supabase session, resolving the signed-in user's `members`
   row + `is_admin`, blocking deactivated members (`is_active = false`),
   and exposing `signInWithPhone`, `signOut`, and `refreshMember`
3. Route guards (`RequireMember`, `RequireAdmin` in
   `src/features/auth/RouteGuards.tsx`) wired into `src/routes/index.tsx`
   for `/member/dashboard`, `/admin`, `/admin/books`, and `/admin/members`
4. Phone+password `LoginPage` (`src/pages/public/LoginPage.tsx`) using
   React Hook Form + Zod, accessible validation/error states, password
   visibility toggle, and role-based post-login redirects
5. `Header.tsx` updated to display the signed-in member's name,
   role-appropriate dashboard link, and `লগআউট` button
6. Admin-only Supabase Edge Functions (`create-member` and
   `reset-member-password` + shared CORS/phone/adminAuth helpers) that
   verify caller `is_admin()` via JWT, use service-role client server-side,
   roll back orphan auth users on insert failure, and log safe entries to
   `activity_logs` (no passwords/secrets stored)
7. Migration `20261223000020_service_role_grants.sql` granting
   `service_role` full access to `public` schema tables/sequences so
   Edge Functions can write to `members`, `member_pledge_history`, and
   `activity_logs`

FILES CREATED:
1. src/utils/phone.ts
2. src/features/auth/authContext.ts
3. src/features/auth/AuthProvider.tsx
4. src/features/auth/useAuth.ts
5. src/features/auth/RouteGuards.tsx
6. supabase/functions/_shared/cors.ts
7. supabase/functions/_shared/phone.ts
8. supabase/functions/_shared/adminAuth.ts
9. supabase/functions/create-member/index.ts
10. supabase/functions/reset-member-password/index.ts
11. supabase/migrations/20261223000020_service_role_grants.sql

FILES MODIFIED:
1. src/main.tsx (wrapped app in <AuthProvider>)
2. src/routes/index.tsx (added RequireMember and RequireAdmin guards)
3. src/pages/public/LoginPage.tsx (replaced placeholder with login form)
4. src/components/layout/Header.tsx (member name, dashboard link, logout)
5. docs/progress.md (this file)

DATABASE CHANGES:
1. supabase/migrations/20261223000020_service_role_grants.sql (applied on
   local Supabase)

TESTS PERFORMED:
1. `npm.cmd run build` (`tsc -b && vite build`) -- 0 errors
2. `npx.cmd oxlint` -- 0 warnings, 0 errors
3. Edge Functions HTTP tests on local Supabase:
   - Member calling `create-member` -> HTTP 403
   - Admin calling `create-member` -> HTTP 201 (auth user + member +
     pledge history + activity_logs created)
   - Admin calling `reset-member-password` -> HTTP 200 (logged to
     activity_logs without password)
   - Newly created member logging in with reset password -> token issued
4. End-to-end browser tests at http://localhost:5173:
   - Logged-out `/member/dashboard` and `/admin` redirect to `/login`
   - Wrong password shows Bengali `role="alert"` error
   - Member login (`01700000002`) redirects to `/member/dashboard`,
     Header shows `রাকিব হোসেন` + `লগআউট`, `/admin` shows 403 view
   - Admin login (`01700000001`) redirects to `/admin`, Header shows
     `Admin User` + `লগআউট`, session persists across page reload
   - Logout redirects back to `/login` and restores `সদস্য লগইন`

KNOWN ISSUES:
- Hosted Supabase project not yet created/deployed (local Supabase only)
- `.env.local` created for local dev (git-ignored)

NEXT PHASE: 4 -- Dynamic Catalog and Search

WAITING FOR APPROVAL: YES
```

## Phase 4 Step 5 (2026-12-23)

- Updated `/admin/books` (`src/pages/admin/BookLoanManagementPage.tsx`) to load and select `category_id`, `publisher_id`, and `language_id` in the existing book form alongside `author_ids`, continuing to use the `save_book_with_authors` RPC.
- Added an inline quick-add section (`বিষয়`, `লেখক`, `প্রকাশনী`, `ভাষা`) using the existing Supabase tables and admin RLS policies (no migration needed). Adding a lookup invalidates the relevant React Query caches (`admin-categories`/`public-categories`, `admin-authors`, `admin-publishers`, `admin-languages`) and immediately selects the new entry in the book form.
- Phase 4 core steps 1–6 are complete; deferred items are listed below.

## Phase 4 Step 6 (2026-12-24)

- Added `src/components/books/BookCopiesPanel.tsx` and mounted it inside each book entry on `/admin/books` (`src/pages/admin/BookLoanManagementPage.tsx`).
- Displays existing `book_inventory` rows (`copy_code` and localized status label: `উপলব্ধ`, `ইস্যুকৃত`, `ক্ষতিগ্রস্ত`, `হারানো`, `মেরামতাধীন`) with accessible loading, empty, and error states.
- Lets admins add a new physical copy with a unique `copy_code` and valid initial status (`available`, `damaged`, `lost`, `under_maintenance`). Duplicate `copy_code` (`23505`) shows a clear Bengali error; successful inserts refresh `['book-inventory', bookId]`, `['catalog-books']`, and `['public-book', bookId]`. No migration needed.
- No delete, issue, return, or renewal actions added (Phase 7 not started).
- Remaining/deferred Phase 4 items: cover image upload, author/publisher pages, subcategory UI.


## Phase 6 Step 1: Member List & Search (2026-12-26)

- Implemented member list and search in `src/pages/admin/MemberManagementPage.tsx` (querying `public.members` with React Query, search by name/phone, status filter `all`/`active`/`inactive`, accessible loading/empty/error states).
- Not browser-tested yet.
- Add, edit, password reset, and deactivation are pending review.

## Phase 6 Step A: Disable Public Sign-Up (2026-12-26)

- Set `"enable_signup": false` in `supabase/config.jsonc` (keeping `auth.email.enabled: true` for synthetic-email login).
- **Deployment note:** Hosted Supabase must also have public sign-ups disabled (`enable_signup = false`) at deployment.

## Phase 6 Completion Summary (2026-12-30)

All planned Phase 6 (Member Management) features are implemented and committed:
- Member list, search (name/phone), and active/inactive filter (`0dca0c9`).
- Inactive-member RLS hardening via migration `000022` and `AuthProvider` sign-out (`2d8eafe`).
- Public sign-up disabled in local `supabase/config.jsonc` (`a0d05f7`; also required on hosted Supabase at deployment).
- Secure member creation via `create-member` Edge Function, no `is_admin` field (`6fdf067`).
- Visible admin navigation to `/admin/books` and `/admin/members` (`99ad034`).
- Profile editing (no phone, no `is_admin`) with `member_pledge_history` recording on pledge changes (`06aaa91`).
- Password reset via `reset-member-password` Edge Function (`4ab7e6c`).
- Deactivate/reactivate with confirmation dialog, unreturned-book warning, and self-deactivation block (`8f2da72`).

## Phase 7 Backend Prep Note (2026-12-30)

- Migration `20261229000023_loan_workflow_rpcs.sql` (`issue_book`, `renew_loan`, `return_book`) is applied and verified against local Supabase (leaving `000023` and regenerated `src/types/database.ts` uncommitted for now).
- Phase 7 loan-management UI has not started.
- True multi-session concurrency tests (parallel archive-vs-issue, double-issue, return-vs-renew) remain untested.

## Phase 7 — Loan workflow (local)

- Added the admin /admin/loans page for issuing available copies to active members, renewing active loans, and recording returns through the issue_book, enew_loan, and eturn_book RPCs. Linked it from the admin dashboard.
- Migration 20261229000023_loan_workflow_rpcs.sql and regenerated src/types/database.ts are applied/generated locally and now committed with this step.
- Verification: build and Oxlint passed. Manual local browser flow passed: issue BK-001 to an active test member, renew due date, return copy; success messages appeared and BK-001 returned to available options. True multi-session concurrency remains untested. Hosted Supabase remains undeployed.


## Phase 7 Step 2: Member Dashboard Loans (2026-12-30)

- Added migration `20261230000024_member_own_loans_rpc.sql` (`get_my_loans()`, `SECURITY DEFINER`, empty `search_path`, explicit `m.auth_user_id = auth.uid() and m.is_active = true`, granted only to `authenticated`) so active members can read their own loans with `book_title` and `copy_code` without opening `book_inventory` to direct queries.
- Regenerated `src/types/database.ts` and implemented `/member/dashboard` (`src/pages/member/MemberDashboardPage.tsx`) showing current loans (with overdue badge) separately from returned history, with Bengali loading, empty, and error states and no member-side loan actions.
- Remaining Phase 7 work: end-to-end browser verification of `/member/dashboard` and true multi-session concurrency testing of `000023`.

- Manual browser verification: logged in as a local member, opened /member/dashboard, and confirmed the member sees their own active loan, book title, copy code, due date, and separate empty returned-history section. The member was denied /admin with the 403 view. No loan data was changed during this check.


## Donations Feature (2026-12-30)

- Added shared constants/helpers in `src/features/donations/constants.ts` (Bengali month names, status/payment labels, date formatting, and `calculateActualPaidTotal()` summing only `paid`/`partial` recorded rows, never `monthly_pledge`).
- Added admin-only `/admin/donations` (`src/pages/admin/DonationManagementPage.tsx`), wired in `src/routes/index.tsx` under `<RequireAdmin />` and linked from `AdminDashboardPage.tsx`. Supports member search/selection, monthly upsert (`onConflict: 'member_id,year,month'`), existing-record notice, quick row edit, filtering by search/year/month/status, total actual paid display, and accessible Bengali loading/empty/validation/error states.
- Added read-only `MemberDonationHistory` (`src/features/donations/MemberDonationHistory.tsx`) on `/member/dashboard` showing the signed-in member's own donation rows under existing RLS and total actual paid amount.
- No migrations or RLS changes needed.
- Local checks actually run:
  - `GET /rest/v1/donations` as `anon` -> `HTTP 401`.
  - Rolled-back SQL check for `member` (own rows only, other=0, insert blocked) and `admin` (upsert updates single row for `member_id, year, month`).
  - `npm.cmd run build` and `npx.cmd oxlint`.
- Not browser-tested or payment-gateway tested.

## Phase 10 — Public site (local implementation)

- Replaced /, /notices, /blood-donors, and /about placeholders with Bengali-first public content and data-backed pages. Notices show published rows only; the donor directory uses lood_donor_directory_public and exposes no phone numbers.
- Added admin-only /admin/notices create/edit/publish controls using existing notices RLS.
- Added migration 20261231000025_public_issued_copy_count.sql to expose an aggregate issued_copies count on the public catalog view without borrower details; applied locally and regenerated types.
- Build and Oxlint passed. Pages have not yet had a browser walkthrough; hosted Supabase remains unconfigured.


## Phase 11: Admin Dashboard Overview Stats (2026-12-30)

- Turned `/admin` (`src/pages/admin/AdminDashboardPage.tsx`) into a read-only overview dashboard using TanStack Query (`['admin-dashboard-overview']`) under the existing `<RequireAdmin />` guard, with no schema/RLS/migration changes.
- Cards implemented:
  - **Library:** total titles, total copies, available copies, issued copies (reusing `book_catalog_public`, matching `HomePage.tsx`).
  - **Loans:** active loans, overdue loans (`due_at < now`, not returned), issued this month.
  - **Members:** active members, inactive members, new members this month.
  - **Donations (actual paid):** this month and this year (reusing `calculateActualPaidTotal()` on `public.donations`, counting only `paid`/`partial`, never pledges).
  - **Notices & Blood Donors:** published notices count and active consenting blood donors count (`blood_donor_directory_public`).
- No mutations added; existing management link cards kept below the overview.

## Bug Fixes from Manual Browser Testing (2026-12-30)

- **`b886a91` — Duplicate admin nav links (`Header.tsx`):** Removed duplicate `বই ব্যবস্থাপনা` and `সদস্য ব্যবস্থাপনা` blocks that rendered twice in both desktop and mobile nav. Verified no other admin links (Loans, Donations) are duplicated.
- **`be9c3d9` — Hero heading contrast (`HomePage.tsx`):** Added `text-paper` on the hero `<h1>` to override the base `h1 { @apply text-ink }` rule in `src/index.css`.
- **New arrivals book covers:** Verified in local `public.books` that 3 of 4 books have empty/null `cover_url` (data gap, not a rendering bug; no code changed).

## Public Leaflet Content Update (2026-12-30)

- Updated `HomePage.tsx` hero subtitle with the center's mission statement and linked `বিস্তারিত জানুন` to `/about`.
- Updated `Footer.tsx` with real Instagram (`IbnUthaymeenDawahCentre`) and Telegram (`t.me/FhHoEMRsFFXIMTf7dauL68`) links.
- Updated `AboutPage.tsx` with the center's printed leaflet sections (1. লক্ষ্য, 2. দাওয়াহ কার্যক্রমসমূহ, 4. সংকলন ও সম্পাদনা, 5. ইবনু তাইমিয়্যাহ ﷻ pull-quote, 6. সদকায়ে জারিয়াহ্ ও বিকাশ/নগদ তথ্য, 7. প্রতিষ্ঠান পরিচিতি).
- Left Section 3 (২৪ দফা বিশ্বাস) with a notice pending the full 1–24 transcription text, and flagged the clipped end of `সামাজিক কার্যক্রম` for user review.

## `/about` Creed & Heading Completion (2026-12-30)

- Populated Section 3 (`৩. আমাদের বিশ্বাস (২৪ দফা)`) in `src/pages/public/AboutPage.tsx` with the full 1–24 creed text (preserving Bangla numerals, sub-points `৪/ক`–`৪/গ`, `৯ (ক)`–`(ঘ)`, `১১ (ক)`–`(ঘ)`, and verbatim clipped point `২৪`).
- Exposed visible numbered heading `৫. অনুপ্রেরণামূলক বাণী` above the pull-quote to match sections 1, 2, 3, 4, and 6.
