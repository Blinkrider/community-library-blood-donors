-- Admin action audit trail (Part 10.4). Never stores passwords, tokens, or
-- other secrets -- only ever written by trusted server-side code paths
-- (RPC functions / triggers you add in later phases as admin actions are
-- built out), never inserted directly by a client role.

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.members(id),
  action text not null,
  table_name text not null,
  record_id uuid,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

create index idx_activity_logs_admin_id on public.activity_logs(admin_id);
create index idx_activity_logs_created_at on public.activity_logs(created_at desc);
