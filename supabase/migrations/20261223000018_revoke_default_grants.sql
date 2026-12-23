-- Supabase's local/cloud Data API defaults may grant broad privileges to
-- anon/authenticated. Remove anonymous grants, then restore only public reads.
revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;

grant select on public.categories, public.languages, public.authors,
  public.publishers, public.books, public.book_authors, public.notices,
  public.book_catalog_public, public.blood_donor_directory_public to anon;

-- Defense in depth: authenticated clients use RLS but must never receive
-- schema-level maintenance privileges or direct writes to audit/views.
revoke truncate, trigger, references on all tables in schema public from authenticated;
revoke insert, update, delete, truncate, trigger, references
  on public.book_catalog_public, public.blood_donor_directory_public,
     public.blood_donor_directory_member
  from authenticated;
revoke insert, update, delete on public.loan_history, public.activity_logs from authenticated;
revoke delete on public.members, public.loans, public.donations,
  public.member_pledge_history from authenticated;
