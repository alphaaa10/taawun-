-- Admin & Super Admin Bootstrap Script
-- 1. First create or sign in with your two real accounts in Taawun (or Supabase → Authentication → Users → Add user).
-- 2. Replace the two placeholder emails below and run in Supabase → SQL Editor.
-- Never commit real passwords or service-role keys anywhere in this repo.

-- Promote one Super Admin account (can approve everything + assign/remove moderators)
update public.profiles
set role = 'super_admin'
where id = (
  select id from auth.users
  where email = 'mdshafiqshaikh10@gmail.com'
);

-- Promote one Admin account (moderator/admin queue + masjid management)
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users
  where email = 'alphaaass@gmail.com'
);

-- Optional: link the Admin account as admin of the demo masjid
-- insert into public.masjid_admins (masjid_id, user_id, role_title)
-- select m.id, u.id, 'Committee Admin'
-- from public.masjids m
-- join auth.users u on u.email = 'YOUR_ADMIN_EMAIL@example.com'
-- where m.slug = 'demo-noor-masjid-vasai-west'
-- on conflict do nothing;

-- Verify roles
select u.email, p.display_name, p.role
from public.profiles p
join auth.users u on u.id = p.id
where p.role in ('admin', 'super_admin', 'moderator')
order by p.role, u.email;
