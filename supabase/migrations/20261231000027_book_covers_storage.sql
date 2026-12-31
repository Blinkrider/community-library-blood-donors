-- Storage bucket for book cover images: public read, admin-only write.
-- Enforces JPG/PNG/WebP and 2 MB max file size at the bucket level.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'book-covers',
  'book-covers',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public reads book covers" on storage.objects;
create policy "Public reads book covers"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'book-covers');

drop policy if exists "Admins upload book covers" on storage.objects;
create policy "Admins upload book covers"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'book-covers' and public.is_admin());

drop policy if exists "Admins update book covers" on storage.objects;
create policy "Admins update book covers"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'book-covers' and public.is_admin())
  with check (bucket_id = 'book-covers' and public.is_admin());

drop policy if exists "Admins delete book covers" on storage.objects;
create policy "Admins delete book covers"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'book-covers' and public.is_admin());
