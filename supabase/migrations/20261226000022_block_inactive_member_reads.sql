-- Block deactivated members from reading their own rows or the member-only
-- blood donor directory even if they still hold an unexpired JWT session.

create or replace function public.current_member_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id
  from public.members
  where auth_user_id = auth.uid()
    and is_active = true;
$$;

drop policy "Members read own profile, admins read all" on public.members;
create policy "Members read own profile, admins read all"
  on public.members for select
  to authenticated
  using ((auth_user_id = auth.uid() and is_active = true) or public.is_admin());

create or replace view public.blood_donor_directory_member
with (security_invoker = false)
as
select m.id as member_id, m.name, m.phone, bd.blood_group, bd.is_available
from public.blood_donors bd
join public.members m on m.id = bd.member_id
where bd.consent = true
  and m.is_active = true
  and public.current_member_id() is not null;

grant select on public.blood_donor_directory_member to authenticated;
revoke all on public.blood_donor_directory_member from anon;
