-- Incremental Migration 004: Staff-created campaigns with admin validation
-- Allows masjid_admin, moderator, admin, and super_admin to create campaigns.
-- masjid_admin and moderator submit as 'pending'; admin and super_admin approve to 'live' (or publish directly).
-- Safe to re-run (idempotent).

-- 1. Allow campaigns without a masjid (admin/moderator-run drives) and store rejection reasons
alter table public.campaigns alter column masjid_id drop not null;

alter table public.campaigns
  add column if not exists rejection_reason text;

-- 2. Expand campaign status check constraint to include 'pending' and 'rejected'
alter table public.campaigns drop constraint if exists campaigns_status_check;
alter table public.campaigns
  add constraint campaigns_status_check
  check (status in ('draft', 'pending', 'live', 'rejected', 'completed', 'closed'));

-- 3. Helper: check if caller is admin or super_admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'super_admin')
  );
$$;

-- 4. Helper: check if caller can create campaigns
create or replace function public.can_create_campaign()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('masjid_admin', 'moderator', 'admin', 'super_admin')
  );
$$;

-- 5. Updated RLS policies for public.campaigns
drop policy if exists campaigns_read on public.campaigns;
create policy campaigns_read on public.campaigns
  for select using (
    status in ('live', 'completed')
    or organizer_id = auth.uid()
    or public.is_moderator()
    or (masjid_id is not null and public.is_masjid_admin(masjid_id))
  );

drop policy if exists campaigns_write on public.campaigns;

drop policy if exists campaigns_insert on public.campaigns;
create policy campaigns_insert on public.campaigns
  for insert with check (
    organizer_id = auth.uid()
    and (
      public.is_admin()
      or (
        public.can_create_campaign()
        and status in ('draft', 'pending')
      )
    )
  );

drop policy if exists campaigns_update on public.campaigns;
create policy campaigns_update on public.campaigns
  for update
  using (
    public.is_admin()
    or (masjid_id is not null and public.is_masjid_admin(masjid_id))
    or (organizer_id = auth.uid() and status in ('draft', 'pending', 'rejected'))
  )
  with check (
    public.is_admin()
    or (masjid_id is not null and public.is_masjid_admin(masjid_id) and status in ('draft', 'pending', 'live', 'completed', 'closed'))
    or (organizer_id = auth.uid() and status in ('draft', 'pending', 'rejected'))
  );

drop policy if exists campaigns_delete on public.campaigns;
create policy campaigns_delete on public.campaigns
  for delete using (
    public.is_admin()
    or (organizer_id = auth.uid() and status in ('draft', 'pending', 'rejected'))
  );

-- 6. Storage policy: allow campaign creators to upload QR/cover images into their own folder in campaign-images
drop policy if exists storage_campaign_write on storage.objects;
create policy storage_campaign_write on storage.objects
  for insert
  with check (
    bucket_id = 'campaign-images'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.can_create_campaign()
  );

-- 7. Allow admins and super_admins to add new masjids directly from /admin
alter table public.masjids
  add column if not exists google_maps_url text;

drop policy if exists masjids_insert on public.masjids;
create policy masjids_insert on public.masjids
  for insert
  with check (public.is_admin());

select 'Migration 004 applied: staff campaigns, storage policy, masjid google_maps_url, and admin creation ready' as result;
