-- Local dev seed data. Run via `supabase db reset` (applies all migrations
-- then this file) against your local Supabase stack. Not meant for
-- production -- no real member PII, and the auth.users rows here have no
-- real passwords (set one locally if you need to actually log in as them
-- via `supabase auth` or the Studio UI).

-- ---------- lookup data ----------

insert into public.languages (id, name, code) values
  ('10000000-0000-0000-0000-000000000001', 'বাংলা', 'bn'),
  ('10000000-0000-0000-0000-000000000002', 'English', 'en');

insert into public.categories (id, name, display_order) values
  ('20000000-0000-0000-0000-000000000001', 'আকিদা', 1),
  ('20000000-0000-0000-0000-000000000002', 'হাদিস', 2),
  ('20000000-0000-0000-0000-000000000003', 'তাফসির', 3),
  ('20000000-0000-0000-0000-000000000004', 'ফিকহ', 4),
  ('20000000-0000-0000-0000-000000000005', 'সিরাত', 5);

insert into public.publishers (id, name) values
  ('30000000-0000-0000-0000-000000000001', 'ইসলামিক ফাউন্ডেশন বাংলাদেশ'),
  ('30000000-0000-0000-0000-000000000002', 'দারুল কলম');

insert into public.authors (id, name, original_name) values
  ('40000000-0000-0000-0000-000000000001', 'ইমাম মুহাম্মদ ইবনে ইসমাইল বুখারী', 'محمد بن إسماعيل البخاري'),
  ('40000000-0000-0000-0000-000000000002', 'ইমাম মুসলিম', 'مسلم بن الحجاج'),
  ('40000000-0000-0000-0000-000000000003', 'ইবনে কাসীর', 'ابن كثير');

-- ---------- books + copies ----------

insert into public.books (id, title, category_id, publisher_id, language_id, edition, publication_year) values
  ('50000000-0000-0000-0000-000000000001', 'সহীহ বুখারী', '20000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '১ম সংস্করণ', 2018),
  ('50000000-0000-0000-0000-000000000002', 'সহীহ মুসলিম', '20000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '১ম সংস্করণ', 2018),
  ('50000000-0000-0000-0000-000000000003', 'তাফসীর ইবনে কাসীর', '20000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', '২য় সংস্করণ', 2020);

insert into public.book_authors (book_id, author_id) values
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001'),
  ('50000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000002'),
  ('50000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000003');

insert into public.book_inventory (book_id, copy_code, status) values
  ('50000000-0000-0000-0000-000000000001', 'BK-001', 'available'),
  ('50000000-0000-0000-0000-000000000001', 'BK-002', 'available'),
  ('50000000-0000-0000-0000-000000000001', 'BK-003', 'available'),
  ('50000000-0000-0000-0000-000000000002', 'BK-004', 'available'),
  ('50000000-0000-0000-0000-000000000002', 'BK-005', 'damaged'),
  ('50000000-0000-0000-0000-000000000003', 'BK-006', 'available');

-- ---------- auth users + members ----------
-- auth.users already exists in a real Supabase project; these ids are only
-- placeholders to link to -- create real accounts via Supabase Auth
-- (sign-up/invite flow) in Phase 3, then update members.auth_user_id to
-- match, rather than inserting auth.users rows by hand in production.

insert into auth.users (id) values
  ('70000000-0000-0000-0000-000000000001'),
  ('70000000-0000-0000-0000-000000000002'),
  ('70000000-0000-0000-0000-000000000003')
on conflict (id) do nothing;

insert into public.members (id, auth_user_id, name, phone, blood_group, is_admin) values
  ('80000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000001', 'Admin User', '8801700000001', null, true);

insert into public.members (id, auth_user_id, name, phone, address, blood_group, monthly_pledge) values
  ('80000000-0000-0000-0000-000000000002', '70000000-0000-0000-0000-000000000002', 'রাকিব হোসেন', '8801700000002', 'কুমিল্লা শহর', 'B+', 200),
  ('80000000-0000-0000-0000-000000000003', '70000000-0000-0000-0000-000000000003', 'সাদিয়া আক্তার', '8801700000003', 'কুমিল্লা শহর', 'O+', null);

insert into public.blood_donors (member_id, blood_group, consent) values
  ('80000000-0000-0000-0000-000000000002', 'B+', true);

-- ---------- a sample loan, donation, and notice ----------

insert into public.loans (book_copy_id, member_id, due_at, issued_by)
select id, '80000000-0000-0000-0000-000000000002', now() + interval '14 days', '80000000-0000-0000-0000-000000000001'
from public.book_inventory where copy_code = 'BK-003';

insert into public.donations (member_id, year, month, amount, payment_method, received_by)
values ('80000000-0000-0000-0000-000000000002', 2026, 12, 200, 'bkash', '80000000-0000-0000-0000-000000000001');

insert into public.notices (title, body, published, created_by) values
  ('লাইব্রেরি খোলার সময়সূচি', 'প্রতিদিন বাদ মাগরিব থেকে এশা পর্যন্ত লাইব্রেরি খোলা থাকবে।', true, '80000000-0000-0000-0000-000000000001');
