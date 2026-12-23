-- Restricted views for data that must be visible more broadly than the
-- underlying table's RLS allows -- each one is deliberately NOT user-scoped
-- (the filter is the same for every viewer), so running as the view owner
-- and bypassing per-row RLS on the base tables is the intended behavior,
-- not a bypass of anything member- or admin-specific. Per-member data
-- (loans, donations, pledge history) is never exposed this way -- those
-- stay plain table queries, protected by the RLS policies in the next
-- migration, so each member only ever sees their own rows.

-- Part 5.7/5.8 + Part 11.2: public catalog availability, without exposing
-- individual copies or borrower identity.
create view public.book_catalog_public
with (security_invoker = false)
as
select
  b.id,
  b.title,
  b.original_title,
  b.category_id,
  c.name as category_name,
  b.publisher_id,
  p.name as publisher_name,
  b.language_id,
  l.name as language_name,
  b.edition,
  b.volume,
  b.isbn,
  b.publication_year,
  b.description,
  b.cover_url,
  b.added_at,
  count(bi.id) as total_copies,
  count(bi.id) filter (where bi.status = 'available') as available_copies
from public.books b
left join public.categories c on c.id = b.category_id
left join public.publishers p on p.id = b.publisher_id
left join public.languages l on l.id = b.language_id
left join public.book_inventory bi on bi.book_id = b.id
where b.archived_at is null
group by b.id, c.name, p.name, l.name;

grant select on public.book_catalog_public to anon, authenticated;

-- Part 2.1 + Part 9 nuance carried over from the original plan: blood group
-- and name are public for consenting donors; the phone number (which lives
-- on members, not blood_donors) is only ever shown to logged-in members.
create view public.blood_donor_directory_public
with (security_invoker = false)
as
select m.id as member_id, m.name, bd.blood_group, bd.is_available
from public.blood_donors bd
join public.members m on m.id = bd.member_id
where bd.consent = true;

grant select on public.blood_donor_directory_public to anon, authenticated;

create view public.blood_donor_directory_member
with (security_invoker = false)
as
select m.id as member_id, m.name, m.phone, bd.blood_group, bd.is_available
from public.blood_donors bd
join public.members m on m.id = bd.member_id
where bd.consent = true;

grant select on public.blood_donor_directory_member to authenticated;
