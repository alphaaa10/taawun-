-- Seed ONE obviously fake demo example in each section of Taawun.
-- Prerequisite: run setup.sql, run 001_super_admin_and_phase2_fixes.sql,
-- and sign in once with at least one account (e.g. your admin account) so owner/organizer FKs exist.
-- Every record is flagged is_demo = true and uses fake phones (+91 90000 ...) and demo UPI IDs.

do $$
declare
  v_owner_id uuid;
  v_masjid_id uuid;
  v_biz_id uuid;
  v_home_cat_id uuid;
  v_camp_id uuid;
begin
  select id into v_owner_id
  from public.profiles
  order by case role when 'super_admin' then 1 when 'admin' then 2 else 3 end, created_at asc
  limit 1;

  if v_owner_id is null then
    raise notice 'No profile found yet. Sign in once in the app (or add a user in Supabase Auth), then re-run this script.';
    return;
  end if;

  -- 1. ONE Demo Masjid + full jamaat timings
  insert into public.masjids (
    name, slug, address_text, locality, city, location,
    phones, show_committee_contact, facilities, verified, verified_at, verified_by,
    donation_info, is_demo
  ) values (
    'Demo Jama Masjid (Vasai West)',
    'demo-noor-masjid-vasai-west',
    'Sample Lane 1, Near Demo Market, Vasai West',
    'Vasai West',
    'Vasai-Virar',
    st_setsrid(st_makepoint(72.8185, 19.3692), 4326)::geography,
    '["+91 90000 00201"]'::jsonb,
    true,
    array['wudu_area','womens_section','parking','ac','madrasa'],
    true, now(), v_owner_id,
    '{"upiId":"demo-noor-masjid@example.upi","upiName":"Demo Jama Masjid Trust","cashContactName":"Demo Trustee Desk","cashContactPhone":"+91 90000 00201","cashContactWhatsapp":"+91 90000 00201","cashNote":"Demo office desk after Fajr and Maghrib."}'::jsonb,
    true
  )
  on conflict (slug) do update set updated_at = now()
  returning id into v_masjid_id;

  insert into public.masjid_admins (masjid_id, user_id, role_title)
  values (v_masjid_id, v_owner_id, 'Demo Committee Admin')
  on conflict do nothing;

  insert into public.jamaat_times (masjid_id, prayer, time, khutbah_time, effective_from, updated_by)
  values
    (v_masjid_id, 'fajr', '05:35', null, current_date, v_owner_id),
    (v_masjid_id, 'dhuhr', '13:30', null, current_date, v_owner_id),
    (v_masjid_id, 'asr', '17:05', null, current_date, v_owner_id),
    (v_masjid_id, 'maghrib', '18:38', null, current_date, v_owner_id),
    (v_masjid_id, 'isha', '20:15', null, current_date, v_owner_id),
    (v_masjid_id, 'jumuah', '13:45', '13:15', current_date, v_owner_id),
    (v_masjid_id, 'eid', '07:30', null, current_date, v_owner_id)
  on conflict (masjid_id, prayer) do nothing;

  -- 2. ONE Demo Business (Home services)
  select id into v_home_cat_id from public.categories where slug = 'home-services' limit 1;

  select id into v_biz_id from public.businesses where slug = 'demo-pipefix-plumbing' limit 1;
  if v_biz_id is null then
    insert into public.businesses (
      owner_id, name, slug, description, phone, whatsapp, show_phone, show_whatsapp,
      email, address_text, landmark, locality, city, location, hours, is_24h,
      languages, tags, halal_verified, status, verified_at, verified_by, is_demo
    ) values (
      v_owner_id,
      'Demo PipeFix Plumbing',
      'demo-pipefix-plumbing',
      'Sample plumbing listing for leak repairs, bathroom fittings, and tank piping across Vasai West.',
      '+91 90000 00001',
      '+91 90000 00001',
      true, true,
      'demo-pipefix@example.invalid',
      'Shop 1, Sample Complex, Vasai West',
      'Near Demo Market',
      'Vasai West',
      'Vasai-Virar',
      st_setsrid(st_makepoint(72.8172, 19.3679), 4326)::geography,
      '{"mode":"custom","days":{"mon":{"closed":false,"ranges":[{"open":"09:00","close":"20:00"}]},"tue":{"closed":false,"ranges":[{"open":"09:00","close":"20:00"}]},"wed":{"closed":false,"ranges":[{"open":"09:00","close":"20:00"}]},"thu":{"closed":false,"ranges":[{"open":"09:00","close":"20:00"}]},"fri":{"closed":false,"ranges":[{"open":"09:00","close":"20:00"}]},"sat":{"closed":false,"ranges":[{"open":"09:00","close":"20:00"}]},"sun":{"closed":true,"ranges":[]}}}'::jsonb,
      false,
      array['English','Hindi','Urdu'],
      array['Muslim-owned','Home visit','Free estimate'],
      false,
      'live', now(), v_owner_id, true
    )
    returning id into v_biz_id;
  end if;

  if v_home_cat_id is not null and v_biz_id is not null then
    insert into public.business_categories (business_id, category_id)
    values (v_biz_id, v_home_cat_id)
    on conflict do nothing;
  end if;

  -- 3. ONE Demo Charity Campaign + 1 item-only update
  select id into v_camp_id from public.campaigns where title = 'Demo Monthly Ration Packs — Vasai West' limit 1;
  if v_camp_id is null then
    insert into public.campaigns (
      masjid_id, organizer_id, type, title, description, locality,
      goal_amount, confirmed_amount, urgency, deadline, status, is_demo
    ) values (
      v_masjid_id, v_owner_id, 'seasonal',
      'Demo Monthly Ration Packs — Vasai West',
      'Sample charity campaign showing rice, flour, oil, and lentil packs delivered discreetly by verified masjid volunteers. Taawun never handles money.',
      'Vasai West',
      100000, 0, 'normal', now() + interval '21 days', 'live', true
    )
    returning id into v_camp_id;

    insert into public.campaign_updates (campaign_id, author_id, body, photo_paths)
    values (
      v_camp_id, v_owner_id,
      'Sample update: first batch of dry ration packs prepared for discreet neighbourhood delivery.',
      '{}'
    );
  end if;

  -- 4. ONE Demo General Announcement + ONE Demo Janaza Notice (expires in 24h for testing)
  if not exists (select 1 from public.announcements where title = 'Demo Weekly Tafseer Gathering') then
    insert into public.announcements (
      masjid_id, author_id, type, title, body, place_text, event_at, expires_at, status, is_demo
    ) values (
      v_masjid_id, v_owner_id, 'event',
      'Demo Weekly Tafseer Gathering',
      'Sample announcement: calm 30-minute reflection after Maghrib every Saturday. Families welcome.',
      'Main prayer hall', now() + interval '2 days', now() + interval '14 days', 'live', true
    );
  end if;

  if not exists (select 1 from public.announcements where title = 'Demo Janaza Prayer Notice') then
    insert into public.announcements (
      masjid_id, author_id, type, title, body, deceased_name, place_text, event_at, expires_at, status, is_demo
    ) values (
      v_masjid_id, v_owner_id, 'janaza',
      'Demo Janaza Prayer Notice',
      'Sample janaza notice for UI testing. Namaz-e-Janaza after Zuhr. Please keep the family in your duas.',
      'Demo Elder (Late)',
      'Demo Jama Masjid courtyard, Vasai West',
      now() + interval '3 hours',
      now() + interval '6 hours',
      'live', true
    );
  end if;

  -- 5. ONE Demo Private Help Request (only visible to owner & masjid admin)
  if not exists (select 1 from public.help_requests where is_demo = true) then
    insert into public.help_requests (
      requester_id, created_by_id, need_category, household_size, description,
      locality, contact_phone, assigned_masjid_id, consent_at, status, is_demo
    ) values (
      v_owner_id, v_owner_id, 'food_ration', 4,
      'Sample private help request (visible only to requester and assigned masjid admin).',
      'Vasai West', '+91 90000 00401', v_masjid_id, now(), 'submitted', true
    );
  end if;

  -- 6. ONE Demo Volunteer (only if owner isn't already registered)
  insert into public.volunteers (
    user_id, skills, areas, availability, has_vehicle, phone, status, verified_by_masjid_id, paused, is_demo
  ) values (
    v_owner_id,
    array['deliver_food','transport'],
    array['Vasai West'],
    '{"days":["sat","sun"],"slots":["morning"]}'::jsonb,
    true, '+91 90000 00103', 'verified', v_masjid_id, false, true
  )
  on conflict (user_id) do nothing;

  raise notice 'Seeded one demo example in each section cleanly.';
end $$;
