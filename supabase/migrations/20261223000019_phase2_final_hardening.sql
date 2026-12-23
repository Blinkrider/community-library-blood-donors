-- Final Phase 2 checks: canonical Bangladesh phone numbers, valid blood
-- groups, and no deactivated members in public/member donor directories.
alter table public.members
  add constraint members_phone_format_check
  check (phone ~ '^880[0-9]{10}$');

alter table public.members
  add constraint members_blood_group_check
  check (blood_group is null or blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-'));

alter table public.blood_donors
  add constraint blood_donors_blood_group_check
  check (blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-'));

create or replace view public.blood_donor_directory_public
with (security_invoker = false)
as
select m.id as member_id, m.name, bd.blood_group, bd.is_available
from public.blood_donors bd
join public.members m on m.id = bd.member_id
where bd.consent = true and m.is_active = true;

grant select on public.blood_donor_directory_public to anon, authenticated;

create or replace view public.blood_donor_directory_member
with (security_invoker = false)
as
select m.id as member_id, m.name, m.phone, bd.blood_group, bd.is_available
from public.blood_donors bd
join public.members m on m.id = bd.member_id
where bd.consent = true and m.is_active = true;

grant select on public.blood_donor_directory_member to authenticated;
