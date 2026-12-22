-- Incremental Migration 003:
--   1. Charity categories ('money', 'clothes', 'food_supply') + 3 exact demo campaigns
--   2. Search Option 1: pg_trgm fuzzy typo matching + expanded everyday synonyms + photos/google_maps_url
--   3. Search Option 2: pgvector semantic search scaffold (safe if pgvector is enabled)
-- Run in Supabase Dashboard → SQL Editor AFTER 002_google_maps_url.sql.

-- 1. Add charity_category to public.campaigns
alter table public.campaigns
  add column if not exists charity_category text not null default 'money';

alter table public.campaigns drop constraint if exists campaigns_charity_category_check;
alter table public.campaigns
  add constraint campaigns_charity_category_check
  check (charity_category in ('money', 'clothes', 'food_supply'));

-- 2. Seed the 3 requested charity campaigns (is_demo = true, fake phones/UPIs)
do $$
declare
  v_masjid_id uuid;
  v_owner_id uuid;
begin
  select id into v_owner_id from public.profiles order by created_at asc limit 1;
  select id into v_masjid_id from public.masjids order by created_at asc limit 1;

  if v_owner_id is not null and v_masjid_id is not null then
    -- Money: Talib-e-Ilm Group Campaign
    if not exists (select 1 from public.campaigns where title = 'Talib-e-Ilm Group Campaign') then
      insert into public.campaigns (
        masjid_id, organizer_id, type, charity_category, title, description,
        locality, goal_amount, confirmed_amount, urgency, deadline, status,
        donation_info, is_demo
      ) values (
        v_masjid_id, v_owner_id, 'general', 'money',
        'Talib-e-Ilm Group Campaign',
        'Supporting deserving students with books, exam fees, and monthly scholarship assistance through the verified Talib-e-Ilm group. Direct to organizer UPI/bank — Taawun never handles money. (Demo contact: +91 90000 00301)',
        'Vasai West', 150000, 0, 'normal', now() + interval '25 days', 'live',
        '{"upiId":"demo-talibeilm@example.upi","upiName":"Demo Talib-e-Ilm Group","cashContactName":"Demo Talib-e-Ilm Coordinator","cashContactPhone":"+91 90000 00301","cashContactWhatsapp":"+91 90000 00301"}'::jsonb,
        true
      );
    end if;

    -- Clothes: Demo Person — Clothes Drive
    if not exists (select 1 from public.campaigns where title = 'Demo Person — Clothes Drive') then
      insert into public.campaigns (
        masjid_id, organizer_id, type, charity_category, title, description,
        locality, urgency, deadline, status, donation_info, is_demo
      ) values (
        v_masjid_id, v_owner_id, 'seasonal', 'clothes',
        'Demo Person — Clothes Drive',
        'Collecting clean, wearable modest clothing, kids outfits, school uniforms, and light blankets. Contact Demo Person (+91 90000 00302) for drop-off or pickup.',
        'Vasai West', 'normal', now() + interval '14 days', 'live',
        '{"cashContactName":"Demo Person (Clothes Drive)","cashContactPhone":"+91 90000 00302","cashContactWhatsapp":"+91 90000 00302","cashNote":"Drop-off open Sat-Sun, 10 AM - 6 PM (Demo point, Vasai West)."}'::jsonb,
        true
      );
    end if;

    -- Food Supply: Demo Person — Food Supply Drive
    if not exists (select 1 from public.campaigns where title = 'Demo Person — Food Supply Drive') then
      insert into public.campaigns (
        masjid_id, organizer_id, type, charity_category, title, description,
        locality, goal_amount, confirmed_amount, urgency, deadline, status,
        donation_info, is_demo
      ) values (
        v_masjid_id, v_owner_id, 'seasonal', 'food_supply',
        'Demo Person — Food Supply Drive',
        'Monthly dry ration kits (rice, wheat flour, dal, oil, sugar, tea) coordinated by Demo Person (+91 90000 00303). Contribute dry goods directly or support kit costs.',
        'Vasai West', 120000, 0, 'urgent', now() + interval '10 days', 'live',
        '{"upiId":"demo-foodsupply@example.upi","upiName":"Demo Person Food Supply","cashContactName":"Demo Person (Food Supply)","cashContactPhone":"+91 90000 00303","cashContactWhatsapp":"+91 90000 00303","cashNote":"Accepting sealed dry ration packs daily after Asr."}'::jsonb,
        true
      );
    end if;
  end if;
end $$;

-- 3. Expand category synonyms with everyday problem phrases
update public.categories set synonyms = array[
  'plumber','nalsaaz','pipe fitter','water leak','leak','pipe burst','sink','tap','bathroom',
  'electrician','bijli','wiring','fan','fan not working','light issue','switch','inverter',
  'carpenter','badhai','furniture','door lock','ac repair','ac not cooling','painter','pest control',
  'appliance repair','fridge','washing machine','mason','mistri'
] where slug = 'home-services';

update public.categories set synonyms = array[
  'biryani','halal','restaurant','caterer','bakery','cake','meat','gosht','chicken','mutton',
  'sweets','mithai','tiffin','dabba','khana','food order','dinner','lunch','shawarma'
] where slug = 'food';

update public.categories set synonyms = array[
  'doctor','clinic','fever','pharmacy','dawai','medical','chemist','lab','blood test',
  'sugar test','pathology','unani','hakeem','homeopathy','dentist','tooth pain'
] where slug = 'health';

-- 4. Upgrade search_businesses with pg_trgm fuzzy typo matching + google_maps_url + photos
drop function if exists public.search_businesses(
  double precision, double precision, double precision, text, uuid[], boolean, numeric, text[], text[], text, integer, integer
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
  google_maps_url text,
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
    b.email, b.website, b.google_maps_url, b.instagram, b.address_text, b.landmark,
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
      or similarity(lower(b.name), lower(p_q)) > 0.25
      or word_similarity(lower(p_q), lower(b.description)) > 0.35
      or exists (
        select 1 from public.business_categories bc
        join public.categories c on c.id = bc.category_id
        where bc.business_id = b.id
          and (
            c.name ilike '%' || p_q || '%'
            or similarity(lower(c.name), lower(p_q)) > 0.3
            or exists (
              select 1 from unnest(c.synonyms) s
              where s ilike '%' || p_q || '%' or similarity(lower(s), lower(p_q)) > 0.35
            )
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
    case
      when p_q is not null and p_q <> '' and p_sort = 'relevance'
        then greatest(similarity(lower(b.name), lower(p_q)), word_similarity(lower(p_q), lower(b.description)))
    end desc nulls last,
    distance_m asc
  limit least(p_limit, 50) offset greatest(p_offset, 0);
$$;

-- 5. Option 2: pgvector semantic search scaffold (safe non-failing setup)
do $$
begin
  create extension if not exists vector;
  alter table public.businesses add column if not exists embedding vector(1536);
  create index if not exists idx_businesses_embedding
    on public.businesses using ivfflat (embedding vector_cosine_ops) with (lists = 50);

  execute $fn$
    create or replace function public.match_businesses_semantic(
      query_embedding vector(1536),
      p_lat double precision,
      p_lng double precision,
      p_radius_m double precision default 15000,
      match_count integer default 15
    )
    returns table (
      id uuid,
      name text,
      locality text,
      distance_m double precision,
      semantic_score double precision
    )
    language sql
    stable
    as $inner$
      select
        b.id,
        b.name,
        b.locality,
        st_distance(b.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography) as distance_m,
        1 - (b.embedding <=> query_embedding) as semantic_score
      from public.businesses b
      where b.status = 'live'
        and b.deleted_at is null
        and b.embedding is not null
        and st_dwithin(b.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography, p_radius_m)
      order by b.embedding <=> query_embedding
      limit least(match_count, 50);
    $inner$;
  $fn$;
exception when others then
  raise notice 'pgvector skipped (not available or insufficient privileges): %', sqlerrm;
end $$;

select 'Migration 003 applied: charity categories, 3 demo campaigns, pg_trgm fuzzy search, and pgvector scaffold' as result;
