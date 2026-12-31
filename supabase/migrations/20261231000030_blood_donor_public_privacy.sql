-- Public blood donor details are limited to what the centre has approved:
-- name, blood group, and availability. Phone numbers and other details stay private.

alter table public.blood_donors
  drop constraint if exists blood_donors_identity_check;

alter table public.blood_donors
  add constraint blood_donors_identity_check
  check (
    member_id is not null
    or (
      nullif(btrim(coalesce(name, '')), '') is not null
      and phone is not null
      and phone ~ '^880[0-9]{10}$'
    )
  );

drop view if exists public.blood_donor_directory_public;
create view public.blood_donor_directory_public
with (security_invoker = false)
as
select
  bd.id as donor_id,
  coalesce(m.name, bd.name) as name,
  bd.blood_group,
  bd.is_available
from public.blood_donors bd
left join public.members m on m.id = bd.member_id
where bd.consent = true
  and bd.is_active = true
  and (bd.member_id is null or m.is_active = true);

grant select on public.blood_donor_directory_public to anon, authenticated;
