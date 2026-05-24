-- Public profile avatar uploads for dashboard settings.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-avatars',
  'profile-avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types,
  updated_at = now();

drop policy if exists "profile_avatars_public_read" on storage.objects;
create policy "profile_avatars_public_read" on storage.objects
for select using (bucket_id = 'profile-avatars');

drop policy if exists "profile_avatars_insert_own" on storage.objects;
create policy "profile_avatars_insert_own" on storage.objects
for insert with check (
  bucket_id = 'profile-avatars'
  and (
    auth.uid()::text = (storage.foldername(name))[1]
    or public.current_profile_id()::text = (storage.foldername(name))[1]
  )
);

drop policy if exists "profile_avatars_update_own" on storage.objects;
create policy "profile_avatars_update_own" on storage.objects
for update using (
  bucket_id = 'profile-avatars'
  and (
    auth.uid()::text = (storage.foldername(name))[1]
    or public.current_profile_id()::text = (storage.foldername(name))[1]
  )
) with check (
  bucket_id = 'profile-avatars'
  and (
    auth.uid()::text = (storage.foldername(name))[1]
    or public.current_profile_id()::text = (storage.foldername(name))[1]
  )
);

drop policy if exists "profile_avatars_delete_own" on storage.objects;
create policy "profile_avatars_delete_own" on storage.objects
for delete using (
  bucket_id = 'profile-avatars'
  and (
    auth.uid()::text = (storage.foldername(name))[1]
    or public.current_profile_id()::text = (storage.foldername(name))[1]
  )
);
