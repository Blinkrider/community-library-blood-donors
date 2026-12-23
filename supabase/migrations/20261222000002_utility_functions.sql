-- Generic "updated_at" trigger, reused by every table that has that column.
-- No table dependency, so it can be created before any table exists.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
