-- Taawun — Idempotent Supabase Database Setup Script
-- Phase 1 deliverable (NOT executed during Phase 1).
-- Paste into Supabase Dashboard → SQL Editor → Run.
-- Safe to re-run: uses IF NOT EXISTS / CREATE OR REPLACE / DROP POLICY IF EXISTS everywhere.

-- ============================================================
-- 1. Extensions
-- ============================================================
create extension if not exists postgis;
create extension if not exists pg_trgm;
create extension if not exists unaccent;

-- ============================================================
-- 2. Tables
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  phone text,
  area_text text not null default 'Vasai West',
  language text not null default 'en' check (language in ('en', 'hi', 'ur', 'mr')),
  role text not null default 'user' check (role in ('user', 'moderator', 'admin')),
  prayer_method text not null default 'Karachi',
  asr_school text not null default 'Hanafi' check (asr_school in ('Hanafi', 'Shafi')),
  hijri_offset smallint not null default 0 check (hijri_offset between -2 and 2),
  primary_masjid_id uuid,
  notification_prefs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories(id) on delete set null,
  slug text not null unique,
  name text not null,
  icon text not null default 'category',
  tint text not null default 'powder',
  sort integer not null default 0,
  synonyms text[] not null default '{}',
  subcategories text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  slug text not null,
  description text not null,
  phone text not null,
  whatsapp text,
  show_phone boolean not null default true,
  show_whatsapp boolean not null default true,
  email text,
  website text,
  instagram text,
  address_text text not null,
  landmark text,
  locality text not null,
  city text not null default 'Vasai-Virar',
  location geography(Point, 4326) not null,
  hours jsonb not null default '{}'::jsonb,
  is_24h boolean not null default false,
  languages text[] not null default '{English,Hindi}',
  tags text[] not null default '{}',
  halal_verified boolean not null default false,
  logo_url text,
  status text not null default 'pending' check (status in ('draft', 'pending', 'live', 'rejected', 'suspended')),
  rejection_reason text,
  verified_at timestamptz,
  verified_by uuid references public.profiles(id) on delete set null,
  avg_rating numeric(3,2) not null default 0,
  review_count integer not null default 0,
  search tsvector,
  is_demo boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_businesses_location on public.businesses using gist (location);
create index if not exists idx_businesses_search on public.businesses using gin (search);
create index if not exists idx_businesses_name_trgm on public.businesses using gin (name gin_trgm_ops);
create index if not exists idx_businesses_status_live on public.businesses (status) where deleted_at is null;

create table if not exists public.business_categories (
  business_id uuid not null references public.businesses(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key (business_id, category_id)
);

create table if not exists public.business_photos (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  url text not null,
  alt text not null default '',
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null default '' check (char_length(body) <= 500),
  owner_reply text,
  owner_reply_at timestamptz,
  status text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at timestamptz not null default now(),
  unique (business_id, user_id)
);

create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, business_id)
);

create table if not exists public.follows (
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('masjid', 'campaign')),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_user_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('business', 'review', 'masjid', 'announcement', 'campaign')),
  target_id uuid not null,
  reason text not null,
  note text,
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_target on public.reports (target_type, target_id);

create table if not exists public.masjids (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  address_text text not null,
  locality text not null,
  city text not null default 'Vasai-Virar',
  location geography(Point, 4326) not null,
  phones jsonb not null default '[]'::jsonb,
  show_committee_contact boolean not null default false,
  facilities text[] not null default '{}',
  photo_url text,
  verified boolean not null default false,
  verified_at timestamptz,
  verified_by uuid references public.profiles(id) on delete set null,
  donation_info jsonb not null default '{}'::jsonb,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_masjids_location on public.masjids using gist (location);

create table if not exists public.masjid_admins (
  masjid_id uuid not null references public.masjids(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_title text not null default 'Committee member',
  created_at timestamptz not null default now(),
  primary key (masjid_id, user_id)
);

create table if not exists public.masjid_claims (
  id uuid primary key default gen_random_uuid(),
  masjid_id uuid not null references public.masjids(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_title text not null,
  phone text not null,
  note text not null default '',
  proof_path text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.jamaat_times (
  id uuid primary key default gen_random_uuid(),
  masjid_id uuid not null references public.masjids(id) on delete cascade,
  prayer text not null check (prayer in ('fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'jumuah', 'eid')),
  time text not null,
  khutbah_time text,
  effective_from date not null default current_date,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (masjid_id, prayer)
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  masjid_id uuid not null references public.masjids(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete set null,
  type text not null check (type in ('general', 'event', 'janaza', 'urgent')),
  title text not null,
  body text not null,
  deceased_name text,
  place_text text,
  event_at timestamptz,
  expires_at timestamptz not null,
  status text not null default 'live' check (status in ('live', 'expired', 'removed')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  masjid_id uuid not null references public.masjids(id) on delete cascade,
  organizer_id uuid not null references public.profiles(id) on delete set null,
  type text not null check (type in ('general', 'family_need', 'seasonal')),
  title text not null,
  description text not null,
  locality text not null,
  goal_amount numeric(12,2),
  confirmed_amount numeric(12,2) not null default 0,
  urgency text not null default 'normal' check (urgency in ('normal', 'urgent')),
  deadline timestamptz,
  status text not null default 'draft' check (status in ('draft', 'live', 'completed', 'closed')),
  cover_url text,
  donation_info jsonb,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.campaign_updates (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete set null,
  body text not null,
  photo_paths text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.pledges (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.campaigns(id) on delete set null,
  masjid_id uuid not null references public.masjids(id) on delete cascade,
  donor_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  mode text not null check (mode in ('upi', 'bank', 'cash')),
  is_anonymous boolean not null default false,
  note text,
  status text not null default 'reported' check (status in ('reported', 'confirmed', 'not_received')),
  confirmed_by uuid references public.profiles(id) on delete set null,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.help_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  created_by_id uuid not null references public.profiles(id) on delete set null,
  need_category text not null check (need_category in ('food_ration', 'medical', 'education_fees', 'rent_utilities', 'marriage_assistance', 'other')),
  household_size smallint not null check (household_size >= 1),
  description text,
  locality text not null,
  approx_location geography(Point, 4326),
  contact_phone text not null,
  contact_whatsapp text,
  assigned_masjid_id uuid not null references public.masjids(id) on delete restrict,
  consent_at timestamptz not null,
  status text not null default 'submitted' check (status in ('submitted', 'under_verification', 'verified', 'being_helped', 'fulfilled', 'closed')),
  verified_by uuid references public.profiles(id) on delete set null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.help_request_notes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.help_requests(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.volunteers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  skills text[] not null default '{}',
  areas text[] not null default '{}',
  availability jsonb not null default '{}'::jsonb,
  has_vehicle boolean not null default false,
  phone text not null,
  status text not null default 'pending' check (status in ('pending', 'verified', 'suspended')),
  verified_by_masjid_id uuid references public.masjids(id) on delete set null,
  paused boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  masjid_id uuid not null references public.masjids(id) on delete cascade,
  volunteer_id uuid not null references public.volunteers(id) on delete cascade,
  help_request_id uuid references public.help_requests(id) on delete set null,
  campaign_id uuid references public.campaigns(id) on delete set null,
  title text not null,
  status text not null default 'assigned' check (status in ('assigned', 'accepted', 'done')),
  due_at timestamptz,
  proof_path text,
  created_at timestamptz not null default now()
);

-- Privacy-safe minimum view for assigned volunteers
create or replace view public.volunteer_task_view
with (security_invoker = true) as
select
  t.id as task_id,
  t.masjid_id,
  t.volunteer_id,
  t.title,
  t.status,
  t.due_at,
  t.proof_path,
  coalesce(split_part(p.display_name, ' ', 1), 'Neighbour') as first_name,
  coalesce(hr.locality, m.locality) as locality,
  hr.need_category,
  coalesce(hr.contact_phone, (m.phones->>0)) as contact_method
from public.tasks t
join public.volunteers v on v.id = t.volunteer_id
join public.masjids m on m.id = t.masjid_id
left join public.help_requests hr on hr.id = t.help_request_id
left join public.profiles p on p.id = hr.requester_id
where v.user_id = auth.uid();

-- ============================================================
-- 3. Helper & RPC functions
-- ============================================================
create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('moderator', 'admin')
  );
$$;

create or replace function public.is_masjid_admin(target_masjid_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.masjid_admins
    where masjid_id = target_masjid_id and user_id = auth.uid()
  ) or public.is_moderator();
$$;

create or replace function public.ping()
returns timestamptz
language sql
stable
security definer
set search_path = public
as $$
  select now();
$$;

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1), 'Neighbour'))
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role and not public.is_moderator() then
    raise exception 'Users cannot change their own role.';
  end if;
  return new;
end;
$$;

create or replace function public.update_business_search_vector()
returns trigger
language plpgsql
as $$
begin
  new.search := to_tsvector(
    'simple',
    coalesce(unaccent(new.name), '') || ' ' ||
    coalesce(unaccent(new.description), '') || ' ' ||
    coalesce(unaccent(new.locality), '') || ' ' ||
    coalesce(array_to_string(new.tags, ' '), '')
  );
  return new;
end;
$$;

create or replace function public.guard_review_insert()
returns trigger
language plpgsql
as $$
declare
  v_owner uuid;
  v_daily_count integer;
begin
  select owner_id into v_owner from public.businesses where id = new.business_id;
  if v_owner = new.user_id then
    raise exception 'You cannot review your own business.';
  end if;
  select count(*) into v_daily_count
  from public.reviews
  where user_id = new.user_id and created_at > now() - interval '24 hours';
  if v_daily_count >= 20 then
    raise exception 'Daily review limit reached.';
  end if;
  return new;
end;
$$;

create or replace function public.recompute_business_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_id uuid;
begin
  target_id := coalesce(new.business_id, old.business_id);
  update public.businesses b
  set
    avg_rating = coalesce((select round(avg(rating)::numeric, 2) from public.reviews where business_id = target_id and status = 'visible'), 0),
    review_count = (select count(*) from public.reviews where business_id = target_id and status = 'visible')
  where b.id = target_id;
  return coalesce(new, old);
end;
$$;

create or replace function public.sync_campaign_confirmed_amount()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_campaign uuid;
begin
  target_campaign := coalesce(new.campaign_id, old.campaign_id);
  if target_campaign is not null then
    update public.campaigns c
    set confirmed_amount = coalesce((
      select sum(amount) from public.pledges
      where campaign_id = target_campaign and status = 'confirmed'
    ), 0)
    where c.id = target_campaign;
  end if;
  return coalesce(new, old);
end;
$$;

create or replace function public.auto_hide_reported_content()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  distinct_reporters integer;
begin
  select count(distinct reporter_id) into distinct_reporters
  from public.reports
  where target_type = new.target_type and target_id = new.target_id and status = 'open';

  if distinct_reporters >= 3 then
    if new.target_type = 'review' then
      update public.reviews set status = 'hidden' where id = new.target_id;
    elsif new.target_type = 'business' then
      update public.businesses set status = 'suspended' where id = new.target_id;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.confirm_pledge(p_pledge_id uuid)
returns public.pledges
language plpgsql
security definer
set search_path = public
as $$
declare
  rec public.pledges;
begin
  select * into rec from public.pledges where id = p_pledge_id;
  if rec.id is null then
    raise exception 'Pledge not found';
  end if;
  if not public.is_masjid_admin(rec.masjid_id) then
    raise exception 'Not authorized';
  end if;
  update public.pledges
  set status = 'confirmed', confirmed_by = auth.uid(), confirmed_at = now()
  where id = p_pledge_id
  returning * into rec;
  return rec;
end;
$$;

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  delete from public.help_requests where requester_id = auth.uid();
  update public.businesses set deleted_at = now() where owner_id = auth.uid();
  delete from public.profiles where id = auth.uid();
end;
$$;

create or replace function public.search_businesses(
  p_lat double precision,
  p_lng double precision,
  p_radius_m double precision default 10000,
  p_q text default null,
  p_category_ids uuid[] default null,
  p_verified_only boolean default false,
  p_min_rating numeric default 0,
  p_sort text default 'nearest',
  p_limit integer default 20,
  p_offset integer default 0
)
returns table (
  id uuid,
  name text,
  locality text,
  avg_rating numeric,
  review_count integer,
  verified_at timestamptz,
  distance_m double precision
)
language sql
stable
as $$
  select
    b.id, b.name, b.locality, b.avg_rating, b.review_count, b.verified_at,
    st_distance(b.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography) as distance_m
  from public.businesses b
  where b.status = 'live'
    and b.deleted_at is null
    and st_dwithin(b.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography, p_radius_m)
    and (not p_verified_only or b.verified_at is not null)
    and (b.avg_rating >= coalesce(p_min_rating, 0))
    and (p_q is null or p_q = '' or b.search @@ plainto_tsquery('simple', unaccent(p_q)) or b.name ilike '%' || p_q || '%')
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

create or replace function public.nearby_masjids(
  p_lat double precision,
  p_lng double precision,
  p_radius_m double precision default 25000,
  p_limit integer default 20
)
returns table (
  id uuid,
  name text,
  locality text,
  verified boolean,
  distance_m double precision
)
language sql
stable
as $$
  select
    m.id, m.name, m.locality, m.verified,
    st_distance(m.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography) as distance_m
  from public.masjids m
  where m.verified = true
    and st_dwithin(m.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography, p_radius_m)
  order by distance_m asc
  limit least(p_limit, 50);
$$;

-- ============================================================
-- 4. Triggers
-- ============================================================
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

drop trigger if exists tr_profiles_updated_at on public.profiles;
create trigger tr_profiles_updated_at before update on public.profiles for each row execute function public.handle_updated_at();

drop trigger if exists tr_profiles_no_role_esc on public.profiles;
create trigger tr_profiles_no_role_esc before update on public.profiles for each row execute function public.prevent_role_escalation();

drop trigger if exists tr_businesses_updated_at on public.businesses;
create trigger tr_businesses_updated_at before update on public.businesses for each row execute function public.handle_updated_at();

drop trigger if exists tr_businesses_search on public.businesses;
create trigger tr_businesses_search before insert or update on public.businesses for each row execute function public.update_business_search_vector();

drop trigger if exists tr_reviews_guard on public.reviews;
create trigger tr_reviews_guard before insert on public.reviews for each row execute function public.guard_review_insert();

drop trigger if exists tr_reviews_rating on public.reviews;
create trigger tr_reviews_rating after insert or update or delete on public.reviews for each row execute function public.recompute_business_rating();

drop trigger if exists tr_pledges_sync on public.pledges;
create trigger tr_pledges_sync after insert or update or delete on public.pledges for each row execute function public.sync_campaign_confirmed_amount();

drop trigger if exists tr_reports_autohide on public.reports;
create trigger tr_reports_autohide after insert on public.reports for each row execute function public.auto_hide_reported_content();

drop trigger if exists tr_masjids_updated_at on public.masjids;
create trigger tr_masjids_updated_at before update on public.masjids for each row execute function public.handle_updated_at();

drop trigger if exists tr_campaigns_updated_at on public.campaigns;
create trigger tr_campaigns_updated_at before update on public.campaigns for each row execute function public.handle_updated_at();

drop trigger if exists tr_help_requests_updated_at on public.help_requests;
create trigger tr_help_requests_updated_at before update on public.help_requests for each row execute function public.handle_updated_at();

-- ============================================================
-- 5. Enable Row Level Security on EVERY table (deny by default)
-- ============================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.businesses enable row level security;
alter table public.business_categories enable row level security;
alter table public.business_photos enable row level security;
alter table public.reviews enable row level security;
alter table public.favorites enable row level security;
alter table public.follows enable row level security;
alter table public.user_blocks enable row level security;
alter table public.reports enable row level security;
alter table public.masjids enable row level security;
alter table public.masjid_admins enable row level security;
alter table public.masjid_claims enable row level security;
alter table public.jamaat_times enable row level security;
alter table public.announcements enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_updates enable row level security;
alter table public.pledges enable row level security;
alter table public.help_requests enable row level security;
alter table public.help_request_notes enable row level security;
alter table public.volunteers enable row level security;
alter table public.tasks enable row level security;

-- Policies
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select using (id = auth.uid() or public.is_moderator());
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists categories_public_read on public.categories;
create policy categories_public_read on public.categories for select using (true);
drop policy if exists categories_mod_write on public.categories;
create policy categories_mod_write on public.categories for all using (public.is_moderator()) with check (public.is_moderator());

drop policy if exists businesses_public_read on public.businesses;
create policy businesses_public_read on public.businesses for select using ((status = 'live' and deleted_at is null) or owner_id = auth.uid() or public.is_moderator());
drop policy if exists businesses_owner_insert on public.businesses;
create policy businesses_owner_insert on public.businesses for insert with check (owner_id = auth.uid() and status in ('draft', 'pending') and verified_at is null);
drop policy if exists businesses_owner_update on public.businesses;
create policy businesses_owner_update on public.businesses for update using (owner_id = auth.uid() or public.is_moderator()) with check (public.is_moderator() or (owner_id = auth.uid() and status in ('draft', 'pending')));

drop policy if exists biz_cats_read on public.business_categories;
create policy biz_cats_read on public.business_categories for select using (true);
drop policy if exists biz_cats_write on public.business_categories;
create policy biz_cats_write on public.business_categories for all using (exists (select 1 from public.businesses b where b.id = business_id and (b.owner_id = auth.uid() or public.is_moderator())));

drop policy if exists biz_photos_read on public.business_photos;
create policy biz_photos_read on public.business_photos for select using (true);
drop policy if exists biz_photos_write on public.business_photos;
create policy biz_photos_write on public.business_photos for all using (exists (select 1 from public.businesses b where b.id = business_id and (b.owner_id = auth.uid() or public.is_moderator())));

drop policy if exists reviews_read on public.reviews;
create policy reviews_read on public.reviews for select using (status = 'visible' or user_id = auth.uid() or public.is_moderator());
drop policy if exists reviews_insert on public.reviews;
create policy reviews_insert on public.reviews for insert with check (user_id = auth.uid());
drop policy if exists reviews_update on public.reviews;
create policy reviews_update on public.reviews for update using (user_id = auth.uid() or public.is_moderator() or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));

drop policy if exists favorites_own on public.favorites;
create policy favorites_own on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists follows_own on public.follows;
create policy follows_own on public.follows for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists blocks_own on public.user_blocks;
create policy blocks_own on public.user_blocks for all using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert with check (reporter_id = auth.uid());
drop policy if exists reports_mod_all on public.reports;
create policy reports_mod_all on public.reports for select using (public.is_moderator() or reporter_id = auth.uid());
drop policy if exists reports_mod_update on public.reports;
create policy reports_mod_update on public.reports for update using (public.is_moderator());

drop policy if exists masjids_read on public.masjids;
create policy masjids_read on public.masjids for select using (verified = true or public.is_masjid_admin(id));
drop policy if exists masjids_update on public.masjids;
create policy masjids_update on public.masjids for update using (public.is_masjid_admin(id));
drop policy if exists masjids_insert_mod on public.masjids;
create policy masjids_insert_mod on public.masjids for insert with check (public.is_moderator());

drop policy if exists masjid_admins_read on public.masjid_admins;
create policy masjid_admins_read on public.masjid_admins for select using (user_id = auth.uid() or public.is_moderator());
drop policy if exists masjid_admins_mod on public.masjid_admins;
create policy masjid_admins_mod on public.masjid_admins for all using (public.is_moderator()) with check (public.is_moderator());

drop policy if exists claims_insert on public.masjid_claims;
create policy claims_insert on public.masjid_claims for insert with check (user_id = auth.uid());
drop policy if exists claims_read on public.masjid_claims;
create policy claims_read on public.masjid_claims for select using (user_id = auth.uid() or public.is_moderator());
drop policy if exists claims_mod_update on public.masjid_claims;
create policy claims_mod_update on public.masjid_claims for update using (public.is_moderator());

drop policy if exists jamaat_read on public.jamaat_times;
create policy jamaat_read on public.jamaat_times for select using (true);
drop policy if exists jamaat_write on public.jamaat_times;
create policy jamaat_write on public.jamaat_times for all using (public.is_masjid_admin(masjid_id)) with check (public.is_masjid_admin(masjid_id));

drop policy if exists announcements_read on public.announcements;
create policy announcements_read on public.announcements for select using ((status = 'live' and expires_at > now()) or public.is_masjid_admin(masjid_id));
drop policy if exists announcements_write on public.announcements;
create policy announcements_write on public.announcements for all using (public.is_masjid_admin(masjid_id)) with check (public.is_masjid_admin(masjid_id));

drop policy if exists campaigns_read on public.campaigns;
create policy campaigns_read on public.campaigns for select using (status in ('live', 'completed') or public.is_masjid_admin(masjid_id));
drop policy if exists campaigns_write on public.campaigns;
create policy campaigns_write on public.campaigns for all using (public.is_masjid_admin(masjid_id)) with check (public.is_masjid_admin(masjid_id));

drop policy if exists campaign_updates_read on public.campaign_updates;
create policy campaign_updates_read on public.campaign_updates for select using (true);
drop policy if exists campaign_updates_write on public.campaign_updates;
create policy campaign_updates_write on public.campaign_updates for all using (exists (select 1 from public.campaigns c where c.id = campaign_id and public.is_masjid_admin(c.masjid_id)));

drop policy if exists pledges_insert on public.pledges;
create policy pledges_insert on public.pledges for insert with check (donor_id = auth.uid() and status = 'reported');
drop policy if exists pledges_read on public.pledges;
create policy pledges_read on public.pledges for select using (donor_id = auth.uid() or public.is_masjid_admin(masjid_id));
drop policy if exists pledges_update on public.pledges;
create policy pledges_update on public.pledges for update using (public.is_masjid_admin(masjid_id));

-- Strictly private help requests (NEVER readable by public)
drop policy if exists help_requests_insert on public.help_requests;
create policy help_requests_insert on public.help_requests for insert with check (requester_id = auth.uid() or created_by_id = auth.uid());
drop policy if exists help_requests_select on public.help_requests;
create policy help_requests_select on public.help_requests for select using (requester_id = auth.uid() or public.is_masjid_admin(assigned_masjid_id));
drop policy if exists help_requests_update on public.help_requests;
create policy help_requests_update on public.help_requests for update using (requester_id = auth.uid() or public.is_masjid_admin(assigned_masjid_id));
drop policy if exists help_requests_delete on public.help_requests;
create policy help_requests_delete on public.help_requests for delete using (requester_id = auth.uid() or public.is_moderator());

drop policy if exists help_notes_all on public.help_request_notes;
create policy help_notes_all on public.help_request_notes for all using (
  exists (select 1 from public.help_requests hr where hr.id = request_id and (hr.requester_id = auth.uid() or public.is_masjid_admin(hr.assigned_masjid_id)))
);

drop policy if exists volunteers_select on public.volunteers;
create policy volunteers_select on public.volunteers for select using (user_id = auth.uid() or (verified_by_masjid_id is not null and public.is_masjid_admin(verified_by_masjid_id)));
drop policy if exists volunteers_insert on public.volunteers;
create policy volunteers_insert on public.volunteers for insert with check (user_id = auth.uid() and status = 'pending');
drop policy if exists volunteers_update on public.volunteers;
create policy volunteers_update on public.volunteers for update using (user_id = auth.uid() or (verified_by_masjid_id is not null and public.is_masjid_admin(verified_by_masjid_id)));

drop policy if exists tasks_select on public.tasks;
create policy tasks_select on public.tasks for select using (public.is_masjid_admin(masjid_id) or exists (select 1 from public.volunteers v where v.id = volunteer_id and v.user_id = auth.uid()));
drop policy if exists tasks_write on public.tasks;
create policy tasks_write on public.tasks for all using (public.is_masjid_admin(masjid_id));

-- ============================================================
-- 6. Storage Buckets & Policies
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('business-photos', 'business-photos', true, 1048576, array['image/webp', 'image/jpeg', 'image/png']),
  ('avatars', 'avatars', true, 524288, array['image/webp', 'image/jpeg', 'image/png']),
  ('campaign-images', 'campaign-images', true, 1048576, array['image/webp', 'image/jpeg', 'image/png']),
  ('verification-docs', 'verification-docs', false, 2097152, array['image/webp', 'image/jpeg', 'image/png', 'application/pdf']),
  ('task-proofs', 'task-proofs', false, 1048576, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

drop policy if exists storage_public_read on storage.objects;
create policy storage_public_read on storage.objects for select using (bucket_id in ('business-photos', 'avatars', 'campaign-images'));

drop policy if exists storage_biz_write on storage.objects;
create policy storage_biz_write on storage.objects for insert with check (
  bucket_id in ('business-photos', 'avatars') and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists storage_private_insert on storage.objects;
create policy storage_private_insert on storage.objects for insert with check (
  bucket_id in ('verification-docs', 'task-proofs') and auth.uid() is not null and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists storage_private_read on storage.objects;
create policy storage_private_read on storage.objects for select using (
  bucket_id in ('verification-docs', 'task-proofs') and ((storage.foldername(name))[1] = auth.uid()::text or public.is_moderator())
);

-- ============================================================
-- 7. Seed Categories (idempotent)
-- ============================================================
insert into public.categories (slug, name, icon, tint, sort, synonyms, subcategories)
values
  ('home-services', 'Home services', 'tools', 'powder', 1, array['plumber','nalsaaz','pipe fitter','electrician','carpenter','ac repair','painter','pest control','appliance repair','mason'], array['Plumber','Electrician','Carpenter','AC repair','Painter','Pest control','Appliance repair','Mason']),
  ('food', 'Food', 'tools-kitchen-2', 'cream', 2, array['biryani','halal','restaurant','caterer','bakery','meat','sweets','tiffin'], array['Restaurants','Caterers','Bakery','Halal meat','Sweets']),
  ('health', 'Health', 'stethoscope', 'mint', 3, array['doctor','clinic','pharmacy','medical','lab','unani','homeopathy'], array['Doctors','Clinics','Pharmacy','Labs','Unani & homeopathy']),
  ('education', 'Education', 'book-2', 'powder', 4, array['tutor','tuition','quran','qari','madrasa','coaching','arabic','urdu'], array['Tuition','Quran teachers','Madrasa','Coaching']),
  ('shops', 'Shops', 'building-store', 'blush', 5, array['grocery','kirana','clothing','attar','perfume','books','electronics','mobile repair','stationery'], array['Grocery','Clothing','Attar & perfume','Books','Electronics','Mobile repair','Stationery']),
  ('services', 'Services', 'briefcase', 'cream', 6, array['tailor','darzi','barber','lawyer','ca','real estate','hajj','umrah','events','courier'], array['Tailor','Salon & barber','Lawyer & notary','CA & accounting','Real estate','Travel & Hajj/Umrah','Events & decor','Photography','Courier']),
  ('vehicles', 'Vehicles', 'car', 'mint', 7, array['mechanic','garage','driver','taxi','rentals'], array['Mechanic','Driver & taxi','Rentals']),
  ('skilled-workers', 'Skilled workers', 'user-check', 'powder', 8, array['cook','bawarchi','maid','driver','labour'], array['Cook','Maid','Driver','Labour'])
on conflict (slug) do update set
  name = excluded.name,
  synonyms = excluded.synonyms,
  subcategories = excluded.subcategories;

-- ============================================================
-- 8. Verification Query (expected: rls_enabled_tables = 22, categories_count = 8, buckets_count = 5)
-- ============================================================
select
  (select count(*) from pg_tables where schemaname = 'public' and rowsecurity = true) as rls_enabled_tables,
  (select count(*) from public.categories) as categories_count,
  (select count(*) from storage.buckets where id in ('business-photos','avatars','campaign-images','verification-docs','task-proofs')) as buckets_count;
