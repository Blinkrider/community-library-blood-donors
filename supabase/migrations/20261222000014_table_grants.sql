-- RLS policies only narrow which ROWS a role can see/change -- Postgres
-- still checks ordinary table-level GRANTs first. Supabase's hosted
-- projects set these up automatically for every new table; since these
-- migrations may also run against a plain self-hosted Postgres, grant them
-- explicitly here so the RLS policies in the next migration actually have
-- any effect instead of failing closed with "permission denied for table".
--
-- IMPORTANT: "grant ... on all tables in schema public" in Postgres also
-- covers VIEWS. anon must NOT get a blanket grant, or it would silently
-- gain access to blood_donor_directory_member (which exposes phone numbers
-- and is meant for logged-in members only) alongside the genuinely public
-- tables -- a blanket grant can only ever ADD access, never narrow the more
-- specific per-view grants in the previous migration. So anon's SELECT
-- grant is listed per-table, naming only what Part 2.1 says a visitor may
-- read; everything else stays unreachable by anon regardless of RLS.
--
-- authenticated gets the broad grant (select/insert/update/delete on every
-- table) because every authenticated-only object in this schema -- the
-- member/admin tables and both authenticated-facing views -- is genuinely
-- meant to be reachable by some authenticated user; RLS policies (next
-- migration) then decide row-by-row what a given member vs. admin may
-- actually see or change.

grant usage on schema public to anon, authenticated;

grant select on
  public.categories,
  public.languages,
  public.authors,
  public.publishers,
  public.books,
  public.book_authors,
  public.notices
to anon;

grant select, insert, update, delete on all tables in schema public to authenticated;

-- Keep the authenticated grant applying automatically to any table added
-- later. Deliberately no equivalent default for anon: a new table/view
-- must earn anon's access with its own explicit grant (as above), the same
-- way blood_donor_directory_public did in the previous migration -- so this
-- exact bug can't quietly recur as the schema grows.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
