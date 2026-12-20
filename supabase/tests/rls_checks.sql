-- RLS verification checks (run in Supabase SQL Editor after setup.sql)
-- 1. Confirm every public table has Row Level Security enabled.
do $$
declare
  unprotected text;
begin
  select string_agg(tablename, ', ')
  into unprotected
  from pg_tables
  where schemaname = 'public' and rowsecurity = false;

  if unprotected is not null then
    raise exception 'Tables missing RLS: %', unprotected;
  end if;
end $$;

-- 2. Confirm ping() works for keep-alive
select public.ping() as keepalive_ok;

-- 3. Confirm anonymous role cannot read private help_requests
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

select 'RLS baseline checks passed' as result;
