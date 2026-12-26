-- Optional obviously fake demo seed for Supabase (Vasai-Virar)
-- Every record is clearly marked is_demo = true with fake phones (+91 90000 ...) and demo UPI IDs.

insert into public.masjids (name, slug, address_text, locality, city, location, phones, show_committee_contact, facilities, verified, donation_info, is_demo)
values
  (
    'Demo Jama Masjid (Vasai West)',
    'demo-noor-masjid-vasai-west',
    'Sample Lane 1, Near Demo Market, Vasai West',
    'Vasai West',
    'Vasai-Virar',
    st_setsrid(st_makepoint(72.8185, 19.3692), 4326)::geography,
    '["+91 90000 00201"]'::jsonb,
    true,
    array['wudu_area','womens_section','parking','ac','madrasa'],
    true,
    '{"upi_id":"demo-noor-masjid@example.upi","upi_name":"Demo Jama Masjid Trust"}'::jsonb,
    true
  ),
  (
    'Demo Salaam Masjid (Nalasopara West)',
    'demo-salaam-masjid-nalasopara-west',
    'Sample Station Road, Nalasopara West',
    'Nalasopara West',
    'Vasai-Virar',
    st_setsrid(st_makepoint(72.7988, 19.4192), 4326)::geography,
    '["+91 90000 00203"]'::jsonb,
    false,
    array['wudu_area','womens_section','ac','wheelchair_access'],
    true,
    '{"upi_id":"demo-salaam@example.upi","upi_name":"Demo Salaam Masjid Trust"}'::jsonb,
    true
  )
on conflict (slug) do nothing;
