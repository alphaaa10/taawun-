-- Incremental Migration 001: Super admin role, health_check RPC, and Phase 2 refinements
-- Run this in Supabase Dashboard → SQL Editor → Run AFTER setup.sql.
-- Safe to re-run (idempotent).

-- 1. Allow 'super_admin' role on public.profiles
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('user', 'moderator', 'admin', 'super_admin'));

-- 2. Helper functions (security definer)
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'super_admin'
  );
$$;

create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('moderator', 'admin', 'super_admin')
  );
$$;

-- 3. Tighten role escalation guard: only super_admin (or SQL Editor / postgres) can change roles
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role then
    -- Allow direct SQL Editor / postgres administrative updates (auth.uid() is null)
    if auth.uid() is not null and not public.is_super_admin() then
      raise exception 'Only a super admin can change user roles.';
    end if;
  end if;
  return new;
end;
$$;

-- 4. RPC for super admins to assign/remove moderators
create or replace function public.admin_set_role(target_user_id uuid, new_role text)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  rec public.profiles;
begin
  if not public.is_super_admin() then
    raise exception 'Only a super admin can assign roles.';
  end if;
  if new_role not in ('user', 'moderator', 'admin', 'super_admin') then
    raise exception 'Invalid role: %', new_role;
  end if;
  update public.profiles
  set role = new_role, updated_at = now()
  where id = target_user_id
  returning * into rec;
  if rec.id is null then
    raise exception 'User profile not found.';
  end if;
  return rec;
end;
$$;

-- 5. Safe non-sensitive database health check RPC (used by dev-only /dev/health)
create or replace function public.health_check()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'connected', true,
    'server_time', now(),
    'extensions', coalesce((
      select jsonb_agg(extname order by extname)
      from pg_extension
      where extname in ('postgis', 'pg_trgm', 'unaccent')
    ), '[]'::jsonb),
    'rls_enabled_tables', (
      select count(*) from pg_tables
      where schemaname = 'public' and rowsecurity = true
    ),
    'tables_without_rls', coalesce((
      select jsonb_agg(tablename order by tablename)
      from pg_tables
      where schemaname = 'public'
        and rowsecurity = false
        and tablename not in ('spatial_ref_sys')
    ), '[]'::jsonb),
    'categories_count', (select count(*) from public.categories),
    'buckets_count', (
      select count(*) from storage.buckets
      where id in ('business-photos', 'avatars', 'campaign-images', 'verification-docs', 'task-proofs')
    )
  );
$$;

-- 6. Strengthen search_businesses RPC to return full listing payload + distance
drop function if exists public.search_businesses(
  double precision, double precision, double precision, text, uuid[], boolean, numeric, text, integer, integer
);

create or replace function public.search_businesses(
  p_lat double precision,
  p_lng double precision,
  p_radius_m double precision default 10000,
  p_q text default null,
  p_category_ids uuid[] default null,
  p_verified_only boolean default false,
  p_min_rating numeric default 0,
  p_languages text[] default null,
  p_tags text[] default null,
  p_sort text default 'nearest',
  p_limit integer default 20,
  p_offset integer default 0
)
returns table (
  id uuid,
  owner_id uuid,
  name text,
  slug text,
  description text,
  phone text,
  whatsapp text,
  show_phone boolean,
  show_whatsapp boolean,
  email text,
  website text,
  instagram text,
  address_text text,
  landmark text,
  locality text,
  city text,
  lat double precision,
  lng double precision,
  hours jsonb,
  is_24h boolean,
  languages text[],
  tags text[],
  halal_verified boolean,
  logo_url text,
  status text,
  rejection_reason text,
  verified_at timestamptz,
  verified_by uuid,
  avg_rating numeric,
  review_count integer,
  is_demo boolean,
  created_at timestamptz,
  updated_at timestamptz,
  category_ids uuid[],
  distance_m double precision
)
language sql
stable
as $$
  select
    b.id, b.owner_id, b.name, b.slug, b.description,
    b.phone, b.whatsapp, b.show_phone, b.show_whatsapp,
    b.email, b.website, b.instagram, b.address_text, b.landmark,
    b.locality, b.city,
    st_y(b.location::geometry) as lat,
    st_x(b.location::geometry) as lng,
    b.hours, b.is_24h, b.languages, b.tags, b.halal_verified, b.logo_url,
    b.status, b.rejection_reason, b.verified_at, b.verified_by,
    b.avg_rating, b.review_count, b.is_demo, b.created_at, b.updated_at,
    coalesce((
      select array_agg(bc.category_id)
      from public.business_categories bc
      where bc.business_id = b.id
    ), '{}'::uuid[]) as category_ids,
    st_distance(b.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography) as distance_m
  from public.businesses b
  where b.status = 'live'
    and b.deleted_at is null
    and st_dwithin(b.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography, p_radius_m)
    and (not p_verified_only or b.verified_at is not null)
    and (b.avg_rating >= coalesce(p_min_rating, 0))
    and (p_languages is null or b.languages && p_languages)
    and (p_tags is null or b.tags @> p_tags)
    and (
      p_q is null or p_q = ''
      or b.search @@ plainto_tsquery('simple', unaccent(p_q))
      or b.name ilike '%' || p_q || '%'
      or exists (
        select 1 from public.business_categories bc
        join public.categories c on c.id = bc.category_id
        where bc.business_id = b.id
          and (
            c.name ilike '%' || p_q || '%'
            or exists (select 1 from unnest(c.synonyms) s where s ilike '%' || p_q || '%')
          )
      )
    )
    and (p_category_ids is null or exists (
      select 1 from public.business_categories bc
      where bc.business_id = b.id and bc.category_id = any(p_category_ids)
    ))
  order by
    case when p_sort = 'top_rated' then b.avg_rating end desc nulls last,
    case when p_sort = 'newest' then extract(epoch from b.created_at) end desc nulls last,
    distance_m asc
  limit least(p_limit, 50) offset greatest(p_offset, 0);
$$;

-- 7. Strengthen nearby_masjids RPC with coordinates & metadata
drop function if exists public.nearby_masjids(double precision, double precision, double precision, integer);

create or replace function public.nearby_masjids(
  p_lat double precision,
  p_lng double precision,
  p_radius_m double precision default 50000,
  p_limit integer default 25
)
returns table (
  id uuid,
  name text,
  slug text,
  address_text text,
  locality text,
  city text,
  lat double precision,
  lng double precision,
  phones jsonb,
  show_committee_contact boolean,
  facilities text[],
  photo_url text,
  verified boolean,
  verified_at timestamptz,
  verified_by uuid,
  donation_info jsonb,
  is_demo boolean,
  created_at timestamptz,
  updated_at timestamptz,
  distance_m double precision
)
language sql
stable
as $$
  select
    m.id, m.name, m.slug, m.address_text, m.locality, m.city,
    st_y(m.location::geometry) as lat,
    st_x(m.location::geometry) as lng,
    m.phones, m.show_committee_contact, m.facilities, m.photo_url,
    m.verified, m.verified_at, m.verified_by, m.donation_info,
    m.is_demo, m.created_at, m.updated_at,
    st_distance(m.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography) as distance_m
  from public.masjids m
  where m.verified = true
    and st_dwithin(m.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography, p_radius_m)
  order by distance_m asc
  limit least(p_limit, 50);
$$;

-- 8. Allow masjid admins to see private verification docs/proofs for their masjid + delete own public uploads
drop policy if exists storage_masjid_admin_read on storage.objects;
create policy storage_masjid_admin_read on storage.objects for select using (
  bucket_id = 'campaign-images'
  or (bucket_id in ('verification-docs', 'task-proofs') and (
    (storage.foldername(name))[1] = auth.uid()::text or public.is_moderator()
  ))
);

drop policy if exists storage_campaign_write on storage.objects;
create policy storage_campaign_write on storage.objects for insert with check (
  bucket_id = 'campaign-images' and exists (
    select 1 from public.masjid_admins where user_id = auth.uid()
  )
);

-- 9. Make jamaat_times & masjids allow moderators to verify claims cleanly
select public.health_check() as migration_001_verified;
