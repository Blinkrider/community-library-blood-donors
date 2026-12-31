-- Support standalone (non-member) blood donors alongside member-linked donors.
-- Public view exposes only consenting, active donors (name, group, availability,
-- area, last_donated_at) and NEVER phone numbers.

alter table public.blood_donors
  alter column member_id drop not null;

alter table public.blood_donors
  add column if not exists name text,
  add column if not exists phone text,
  add column if not exists area text,
  add column if not exists last_donated_at date,
  add column if not exists consented_at timestamptz,
  add column if not exists is_active boolean not null default true;

alter table public.blood_donors
  drop constraint if exists blood_donors_identity_check;

alter table public.blood_donors
  add constraint blood_donors_identity_check
  check (
    member_id is not null
    or (
      nullif(btrim(coalesce(name, '')), '') is not null
      and phone ~ '^880[0-9]{10}$'
    )
  );

drop view if exists public.blood_donor_directory_public;
create view public.blood_donor_directory_public
with (security_invoker = false)
as
select
  bd.id as donor_id,
  bd.member_id,
  coalesce(m.name, bd.name) as name,
  bd.blood_group,
  bd.is_available,
  coalesce(bd.area, m.address) as area,
  bd.last_donated_at
from public.blood_donors bd
left join public.members m on m.id = bd.member_id
where bd.consent = true
  and bd.is_active = true
  and (bd.member_id is null or m.is_active = true);

grant select on public.blood_donor_directory_public to anon, authenticated;

drop view if exists public.blood_donor_directory_member;
create view public.blood_donor_directory_member
with (security_invoker = false)
as
select
  bd.id as donor_id,
  bd.member_id,
  coalesce(m.name, bd.name) as name,
  coalesce(m.phone, bd.phone) as phone,
  bd.blood_group,
  bd.is_available,
  coalesce(bd.area, m.address) as area,
  bd.last_donated_at
from public.blood_donors bd
left join public.members m on m.id = bd.member_id
where bd.consent = true
  and bd.is_active = true
  and (bd.member_id is null or m.is_active = true)
  and public.current_member_id() is not null;

grant select on public.blood_donor_directory_member to authenticated;
revoke all on public.blood_donor_directory_member from anon;
