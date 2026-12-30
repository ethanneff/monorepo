-- The oldest version of each app that may still open, and the one people should
-- have. Change them in the dashboard's table editor. An app without a row never
-- asks anyone to update.
create table public.app_versions (
  app text not null references public.apps (id),
  platform text not null check (platform in ('android', 'ios')),
  -- Below this, the app only shows how to update.
  minimum text not null check (minimum ~ '^\d{1,9}\.\d{1,9}\.\d{1,9}$'),
  -- Below this, the app suggests an update that people can put off.
  latest text not null check (latest ~ '^\d{1,9}\.\d{1,9}\.\d{1,9}$'),
  store_url text not null check (store_url ~ '^(https://apps\.apple\.com/|market://details\?id=)'),
  primary key (app, platform),
  -- Or an update could leave someone locked out.
  constraint latest_may_open check (
    string_to_array(minimum, '.')::int[] <= string_to_array(latest, '.')::int[]
  )
);

-- No policies: apps can only use the function below.
alter table public.app_versions enable row level security;
revoke all on public.app_versions from public, anon, authenticated;

-- How often each version asked, by day, to see when nobody uses one any more. It
-- doesn't say who asked.
create table public.app_version_checks (
  app text not null references public.apps (id),
  platform text not null,
  version text not null,
  day date not null,
  checks integer not null default 1,
  primary key (app, platform, day, version)
);

alter table public.app_version_checks enable row level security;
revoke all on public.app_version_checks from public, anon, authenticated;

-- Counts the check, and returns what someone with this version should do. Nothing
-- when it is new enough. The rule is here and not in the apps, so it can change
-- for versions already out.
create function public.get_app_update(app_id text, platform_name text, version text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  installed int[];
  today date := (now() at time zone 'utc')::date;
begin
  if version !~ '^\d{1,9}\.\d{1,9}\.\d{1,9}$'
    or platform_name not in ('android', 'ios')
    or not exists (select from public.apps where id = app_id)
  then
    return null;
  end if;

  update public.app_version_checks as seen set checks = seen.checks + 1
  where seen.app = app_id and seen.platform = platform_name
    and seen.day = today and seen.version = get_app_update.version;

  -- Anyone can ask, so made-up versions must not fill the table.
  if not found and (
    select count(*) from public.app_version_checks as seen
    where seen.app = app_id and seen.platform = platform_name and seen.day = today
  ) < 100 then
    insert into public.app_version_checks as seen (app, platform, version, day)
    values (app_id, platform_name, get_app_update.version, today)
    on conflict on constraint app_version_checks_pkey do update set checks = seen.checks + 1;
  end if;

  installed := string_to_array(version, '.')::int[];

  return (
    select jsonb_build_object(
      'latest', known.latest,
      'status', case when installed < string_to_array(known.minimum, '.')::int[] then 'required' else 'optional' end,
      'store_url', known.store_url
    )
    from public.app_versions as known
    where known.app = app_id and known.platform = platform_name
      and installed < string_to_array(known.latest, '.')::int[]
  );
end;
$$;

revoke execute on function public.get_app_update(text, text, text) from public;
grant execute on function public.get_app_update(text, text, text) to anon, authenticated;
