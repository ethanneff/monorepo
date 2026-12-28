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
  -- Empty when the person deleted what it said, which is not the same as no note.
  note text,
  -- Whether they did the challenge's easier version.
  easier boolean,
  has_photo boolean not null default false,
  finished_at bigint,
  -- A deleted memory keeps its day and challenge, so other phones learn of it.
  deleted_at bigint,
  -- When the person changed it, by their phone's clock.
  updated_at bigint not null,
  -- When it arrived here. Phones ask for what arrived since they last looked.
  saved_at timestamptz not null,
  primary key (user_id, id),
  constraint deleted_says_nothing check (
    deleted_at is null
    or (num_nonnulls(note, longer, easier, journey_id, finished_at) = 0 and not has_photo)
  ),
  foreign key (user_id, app) references public.app_access (user_id, app) on delete cascade
);
create index stretch_entries_saved on public.stretch_entries (user_id, saved_at, id);

create table public.stretch_profiles (
  user_id uuid primary key,
  app text not null generated always as ('stretch') stored,
  -- Choices, what they prefer, paces, reminder, journey, and seed, in the shape the app keeps.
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

-- Saves entries and the profile. A finished entry wins over an open or swapped
-- one, whatever the times say. Then the newest change wins, and deleting is one
-- too, but a note or an answer is never lost to a copy without one. The app's
-- `mergeEntries` follows the same rules.
create function public.stretch_push(entries jsonb, profile jsonb default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  arrived timestamptz;
  said text[] := array['note', 'longer', 'easier', 'journey_id', 'finished_at', 'has_photo'];
begin
  if not public.has_app_access('stretch') then
    raise exception 'No access to this app';
  end if;

  -- One push at a time for each person. Otherwise a slow one could show up with
  -- a time that their other phone has already passed.
  perform pg_advisory_xact_lock(hashtextextended('stretch_push ' || me, 0));
  arrived := clock_timestamp();

  -- What was said about a deleted memory never gets in, whatever a phone sends.
  select coalesce(
    jsonb_agg(case when sent ->> 'deleted_at' is null then sent else sent - said end),
    '[]'
  ) into entries from jsonb_array_elements(entries) as sent;

  -- An older copy can still hold the only note or answer.
  update public.stretch_entries as saved set
    longer = coalesce(saved.longer, sent.longer),
    note = coalesce(saved.note, sent.note),
    saved_at = arrived
  from jsonb_populate_recordset(null::public.stretch_entries, entries) as sent
  where saved.user_id = me and saved.id = sent.id
    and saved.status = 'done' and saved.deleted_at is null
    and sent.status = 'done' and sent.deleted_at is null
    and sent.updated_at <= saved.updated_at
    and (
      (saved.longer is null and sent.longer is not null)
      or (saved.note is null and sent.note is not null)
    );

  insert into public.stretch_entries as saved (
    user_id, id, challenge_id, day, source, status, journey_id, longer, note,
    easier, has_photo, finished_at, deleted_at, updated_at, saved_at
  )
  select
    me, id, challenge_id, day, source, status, journey_id, longer, note,
    easier, coalesce(has_photo, false), finished_at, deleted_at, updated_at, arrived
  from jsonb_populate_recordset(null::public.stretch_entries, entries)
  on conflict (user_id, id) do update set
    challenge_id = excluded.challenge_id,
    day = excluded.day,
    source = excluded.source,
    status = excluded.status,
    journey_id = excluded.journey_id,
    longer = case when excluded.deleted_at is null then coalesce(excluded.longer, saved.longer) end,
    note = case when excluded.deleted_at is null then coalesce(excluded.note, saved.note) end,
    easier = excluded.easier,
    has_photo = excluded.has_photo,
    finished_at = excluded.finished_at,
    deleted_at = excluded.deleted_at,
    updated_at = greatest(excluded.updated_at, saved.updated_at),
    saved_at = excluded.saved_at
  where case
    when saved.status = 'done' and excluded.status in ('active', 'swapped') then false
    when excluded.status = 'done' and saved.status in ('active', 'swapped') then true
    else excluded.updated_at > saved.updated_at
  end;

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
