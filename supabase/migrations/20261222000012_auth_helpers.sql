-- Helper functions used inside RLS policies, written AFTER members exists.
-- SECURITY DEFINER + a locked, empty search_path is the hardened pattern:
-- it lets these functions read public.members regardless of the calling
-- role's own RLS grants (avoiding policy recursion when a policy ON
-- members itself calls is_admin()), while the empty search_path plus
-- fully-qualified "public.members" prevents a search_path-injection attack
-- from redirecting these lookups to an attacker-created table.

create or replace function public.current_member_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.members where auth_user_id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select is_admin from public.members
       where auth_user_id = auth.uid() and is_active = true),
    false
  );
$$;

revoke all on function public.current_member_id() from public;
revoke all on function public.is_admin() from public;
grant execute on function public.current_member_id() to authenticated;
grant execute on function public.is_admin() to authenticated, anon;
