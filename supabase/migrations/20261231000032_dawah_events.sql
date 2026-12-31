-- Dawah events / classes (দারস ও অনুষ্ঠান): public reads published events,
-- admins manage all events.

create table public.dawah_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  speaker text,
  event_date date not null,
  event_time text,
  location text not null,
  description text,
  published boolean not null default true,
  created_by uuid references public.members(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_dawah_events_published_date
  on public.dawah_events(published, event_date asc);

create trigger trg_dawah_events_set_updated_at
  before update on public.dawah_events
  for each row execute function public.set_updated_at();

alter table public.dawah_events enable row level security;

create policy "Public reads published dawah events, admins read all"
  on public.dawah_events for select
  to anon, authenticated
  using (published = true or public.is_admin());

create policy "Admins manage dawah events"
  on public.dawah_events for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.dawah_events to anon;
grant select, insert, update, delete on public.dawah_events to authenticated;
grant all on public.dawah_events to service_role;
