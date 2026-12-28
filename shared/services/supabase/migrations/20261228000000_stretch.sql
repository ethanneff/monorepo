-- What Stretch backs up. Photos stay on the phone, so there is no column for them.
create table public.stretch_entries (
  user_id uuid not null,
  app text not null generated always as ('stretch') stored,
  -- Made on the phone.
  id text not null check (length(id) between 1 and 100),
  challenge_id text not null,
  day date not null,
  source text not null,
  status text not null,
  journey_id text,
  longer smallint check (longer between 1 and 5),
  note text,
  has_photo boolean not null default false,
  finished_at bigint,
  -- A deleted memory keeps its row without the note, so other phones learn of it.
  deleted_at bigint check (deleted_at is null or note is null),
  -- When the person changed it, by their phone's clock. The newest change wins.
  updated_at bigint not null,
  -- When it arrived here. Phones ask for what arrived since they last looked.
  saved_at timestamptz not null,
  primary key (user_id, id),
  foreign key (user_id, app) references public.app_access (user_id, app) on delete cascade
);
create index stretch_entries_saved on public.stretch_entries (user_id, saved_at, id);

create table public.stretch_profiles (
  user_id uuid primary key,
  app text not null generated always as ('stretch') stored,
  -- Choices, paces, reminder, journey, and seed, in the shape the app keeps.
  profile jsonb not null check (jsonb_typeof(profile) = 'object'),
  updated_at bigint not null,
  foreign key (user_id, app) references public.app_access (user_id, app) on delete cascade
);

alter table public.stretch_entries enable row level security;
alter table public.stretch_profiles enable row level security;

-- Phones write only through `stretch_push`, so an old change can't replace a new one.
revoke all on public.stretch_entries, public.stretch_profiles from public, anon, authenticated;
grant select on public.stretch_entries, public.stretch_profiles to authenticated;

create policy "own rows" on public.stretch_entries for select to authenticated
  using (user_id = (select auth.uid()) and (select public.has_app_access('stretch')));
create policy "own rows" on public.stretch_profiles for select to authenticated
  using (user_id = (select auth.uid()) and (select public.has_app_access('stretch')));

-- Saves each entry, and the profile, that is newer than what is here.
create function public.stretch_push(entries jsonb, profile jsonb default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  arrived timestamptz;
begin
  if not public.has_app_access('stretch') then
    raise exception 'No access to this app';
  end if;

  -- One push at a time for each person. Otherwise a slow one could show up with
  -- a time that their other phone has already passed.
  perform pg_advisory_xact_lock(hashtextextended('stretch_push ' || me, 0));
  arrived := clock_timestamp();

  insert into public.stretch_entries as saved (
    user_id, id, challenge_id, day, source, status, journey_id, longer, note,
    has_photo, finished_at, deleted_at, updated_at, saved_at
  )
  select
    me, id, challenge_id, day, source, status, journey_id, longer, note,
    coalesce(has_photo, false), finished_at, deleted_at, updated_at, arrived
  from jsonb_to_recordset(entries) as sent (
    id text, challenge_id text, day date, source text, status text,
    journey_id text, longer smallint, note text, has_photo boolean,
    finished_at bigint, deleted_at bigint, updated_at bigint
  )
  on conflict (user_id, id) do update set
    challenge_id = excluded.challenge_id,
    day = excluded.day,
    source = excluded.source,
    status = excluded.status,
    journey_id = excluded.journey_id,
    longer = excluded.longer,
    note = excluded.note,
    has_photo = excluded.has_photo,
    finished_at = excluded.finished_at,
    deleted_at = excluded.deleted_at,
    updated_at = excluded.updated_at,
    saved_at = excluded.saved_at
  where excluded.updated_at > saved.updated_at;

  if profile is not null then
    insert into public.stretch_profiles as saved (user_id, profile, updated_at)
    values (me, profile - 'updatedAt', (profile ->> 'updatedAt')::bigint)
    on conflict (user_id) do update set
      profile = excluded.profile,
      updated_at = excluded.updated_at
    where excluded.updated_at > saved.updated_at;
  end if;
end;
$$;

-- What arrived after a row the phone has seen, oldest first, 500 at a time.
create function public.stretch_pull(after_time timestamptz, after_id text)
returns setof public.stretch_entries
language sql stable set search_path = '' as $$
  select * from public.stretch_entries
  where user_id = auth.uid() and (saved_at, id) > (after_time, after_id)
  order by saved_at, id
  limit 500;
$$;

revoke execute on function public.stretch_push(jsonb, jsonb), public.stretch_pull(timestamptz, text) from public, anon;
grant execute on function public.stretch_push(jsonb, jsonb), public.stretch_pull(timestamptz, text) to authenticated;
