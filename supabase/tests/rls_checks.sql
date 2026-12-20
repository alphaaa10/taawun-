-- RLS Security & Privilege Escalation Checks
-- Run in Supabase SQL Editor after setup.sql and migrations/001_super_admin_and_phase2_fixes.sql.

-- 1. Confirm EVERY public table has RLS enabled
do $$
declare
  unprotected text;
begin
  select string_agg(tablename, ', ')
  into unprotected
  from pg_tables
  where schemaname = 'public'
    and rowsecurity = false
    and tablename not in ('spatial_ref_sys');
  if unprotected is not null then
    raise exception 'SECURITY FAILURE — tables missing RLS: %', unprotected;
  end if;
end $$;

-- 2. Confirm ping() and health_check() work
select public.ping() as keepalive_ok;
select public.health_check() as health_snapshot;

-- 3. Confirm anon cannot read private help_requests
set local role anon;
do $$
declare
  cnt integer;
begin
  select count(*) into cnt from public.help_requests;
  if cnt > 0 then
    raise exception 'SECURITY FAILURE: anon can read help_requests (%)', cnt;
  end if;
end $$;
reset role;

-- 4. Confirm role constraint includes super_admin
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_role_check'
      and pg_get_constraintdef(oid) like '%super_admin%'
  ) then
    raise exception 'Missing super_admin in profiles_role_check — run migration 001.';
  end if;
end $$;

-- 5. Verify role escalation trigger blocks regular authenticated users
do $$
declare
  v_user uuid;
  v_failed boolean := false;
begin
  select id into v_user from public.profiles where role = 'user' limit 1;
  if v_user is not null then
    perform set_config('request.jwt.claims', json_build_object('sub', v_user, 'role', 'authenticated')::text, true);
    set local role authenticated;
    begin
      update public.profiles set role = 'super_admin' where id = v_user;
    exception when others then
      v_failed := true;
    end;
    reset role;
    if not v_failed then
      raise exception 'SECURITY FAILURE: regular user escalated own role!';
    end if;
  end if;
end $$;

select 'All RLS and privilege-escalation checks passed' as result;
