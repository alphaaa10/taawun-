-- Incremental Migration 002: Google Business Profile / Maps link + business_photos owner policy
-- Run in Supabase Dashboard → SQL Editor → Run AFTER 001_super_admin_and_phase2_fixes.sql.
-- Safe to re-run (idempotent).

alter table public.businesses
  add column if not exists google_maps_url text;

-- Ensure business_photos are readable by everyone and writable by listing owner / moderator
drop policy if exists biz_photos_read on public.business_photos;
create policy biz_photos_read on public.business_photos
  for select using (true);

drop policy if exists biz_photos_write on public.business_photos;
create policy biz_photos_write on public.business_photos
  for all
  using (
    exists (
      select 1 from public.businesses b
      where b.id = business_id and (b.owner_id = auth.uid() or public.is_moderator())
    )
  )
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = business_id and (b.owner_id = auth.uid() or public.is_moderator())
    )
  );

-- Ensure storage policy allows authenticated users to upload inside their own folder in business-photos
drop policy if exists storage_biz_write on storage.objects;
create policy storage_biz_write on storage.objects
  for insert
  with check (
    bucket_id in ('business-photos', 'avatars')
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

select 'Migration 002 applied: google_maps_url and photo policies verified' as result;
