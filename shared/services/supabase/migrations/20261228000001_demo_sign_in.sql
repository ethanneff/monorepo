-- When someone tried the fixed code of a demo account. See the function `demo-sign-in`.
create table public.demo_tries (tried_at timestamptz not null default now());

-- No policies: only the server uses it, through the function below.
alter table public.demo_tries enable row level security;
revoke all on public.demo_tries from public, anon, authenticated;

-- Counts a try. Returns whether there were fewer than 20 in the last hour, so
-- guessing one of a million codes takes years.
create function public.take_demo_try() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  lately integer;
begin
  -- One at a time, or many tries at once would all count the same number.
  perform pg_advisory_xact_lock(hashtextextended('take_demo_try', 0));
  delete from public.demo_tries where tried_at < now() - interval '1 hour';
  select count(*) into lately from public.demo_tries;
  if lately >= 20 then
    return false;
  end if;
  insert into public.demo_tries default values;
  return true;
end;
$$;

revoke execute on function public.take_demo_try() from public, anon, authenticated;
grant execute on function public.take_demo_try() to service_role;
