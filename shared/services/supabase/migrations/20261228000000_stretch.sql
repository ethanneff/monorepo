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
  -- When they said it. Other changes to the day leave it alone.
  longer_at bigint,
  -- Empty when the person deleted what it said, which is not the same as no note.
  note text,
  note_at bigint,
  -- Whether they did the challenge's easier version.
  easier boolean,
  has_photo boolean not null default false,
  finished_at bigint,
  -- A deleted memory keeps its day and challenge, so other phones learn of it.
  deleted_at bigint,
  -- When it was last deleted, if another phone changed it once more after that.
  cleared_at bigint,
  -- When the person changed it, by their phone's clock. Below zero for a pick
  -- that nobody used yet.
  updated_at bigint not null,
  -- When it arrived here. Phones ask for what arrived since they last looked.
  saved_at timestamptz not null,
  primary key (user_id, id),
  constraint deleted_says_nothing check (
    deleted_at is null
    or (num_nonnulls(note, note_at, longer, longer_at, easier, journey_id, finished_at, cleared_at) = 0 and not has_photo)
  ),
  foreign key (user_id, app) references public.app_access (user_id, app) on delete cascade
);
create index stretch_entries_saved on public.stretch_entries (user_id, saved_at, id);

create table public.stretch_profiles (
  user_id uuid primary key,
  app text not null generated always as ('stretch') stored,
  -- Choices, what they prefer, paces, reminder, journey, and seed, each apart:
  -- {"comfort": {"at": 1798482000000, "value": 2}}. `at` is when it last changed.
  profile jsonb not null check (jsonb_typeof(profile) = 'object'),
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

-- Joins two copies of a day. It gives the same day in whatever order copies
-- arrive, and however often, so three phones can't end up apart. The app's
-- `joinEntries` does the same, and the database tests compare the two.
--
-- A finished day wins over an open or swapped one, whatever the times say. Then
-- the newest change wins, and deleting is one too. The other columns only decide
-- between changes of the same moment. A note and an answer have times of their
-- own: the newest is kept, unless the day was deleted after it was said.
create function public.stretch_join(a public.stretch_entries, b public.stretch_entries)
returns public.stretch_entries
language plpgsql immutable set search_path = '' as $$
declare
  joined public.stretch_entries;
  cleared bigint;
begin
  select copy.* into joined
  from (select (a).* union all select (b).*) as copy
  order by
    (copy.status not in ('active', 'swapped')) desc,
    copy.updated_at desc,
    (copy.deleted_at is not null) desc,
    copy.status collate "C" desc,
    copy.challenge_id collate "C" desc,
    copy.source collate "C" desc,
    copy.day desc,
    coalesce(copy.journey_id, '') collate "C" desc,
    coalesce(copy.finished_at, 0) desc,
    coalesce(copy.easier::int, -1) desc,
    copy.has_photo desc,
    coalesce(copy.deleted_at, 0) desc
  limit 1;

  joined.longer := null;
  joined.longer_at := null;
  joined.note := null;
  joined.note_at := null;
  joined.cleared_at := null;

  if joined.status in ('active', 'swapped') or joined.deleted_at is not null then
    return joined;
  end if;

  select max(case when copy.deleted_at is null then copy.cleared_at else copy.updated_at end)
  into cleared
  from (select (a).* union all select (b).*) as copy
  where copy.status not in ('active', 'swapped');

  joined.cleared_at := cleared;

  select copy.longer, least(copy.longer_at, copy.updated_at)
  into joined.longer, joined.longer_at
  from (select (a).* union all select (b).*) as copy
  where copy.status not in ('active', 'swapped') and copy.longer is not null
    and (cleared is null or least(copy.longer_at, copy.updated_at) > cleared)
  order by 2 desc, 1 desc
  limit 1;

  select copy.note, least(copy.note_at, copy.updated_at)
  into joined.note, joined.note_at
  from (select (a).* union all select (b).*) as copy
  where copy.status not in ('active', 'swapped') and copy.note is not null
    and (cleared is null or least(copy.note_at, copy.updated_at) > cleared)
  order by 2 desc, copy.note collate "C" desc
  limit 1;

  return joined;
end;
$$;

-- Joins two phones' settings one by one. The latest change of each wins. The
-- app's `joinSettings` does the same.
create function public.stretch_join_settings(a jsonb, b jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(latest.key, latest.value), '{}')
  from (
    select distinct on (setting.key) setting.key, setting.value
    from (select * from jsonb_each(a) union all select * from jsonb_each(b)) as setting
    order by
      setting.key,
      (setting.value ->> 'at')::numeric desc,
      (setting.value -> 'value')::text collate "C" desc
  ) as latest;
$$;

-- Saves days and settings, each joined with what is there. Only what changes
-- gets a new time of arrival, so phones never fetch the same thing again.
create function public.stretch_push(entries jsonb, profile jsonb default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  arrived timestamptz;
  sent public.stretch_entries;
  saved public.stretch_entries;
  joined public.stretch_entries;
begin
  if not public.has_app_access('stretch') then
    raise exception 'No access to this app';
  end if;

  -- One push at a time for each person. Otherwise a slow one could show up with
  -- a time that their other phone has already passed.
  perform pg_advisory_xact_lock(hashtextextended('stretch_push ' || me, 0));
  arrived := clock_timestamp();

  for sent in select * from jsonb_populate_recordset(null::public.stretch_entries, entries) loop
    sent.user_id := me;
    sent.app := 'stretch';
    sent.saved_at := arrived;
    sent.has_photo := coalesce(sent.has_photo, false);
    sent.longer_at := case when sent.longer is not null then coalesce(sent.longer_at, sent.updated_at) end;
    sent.note_at := case when sent.note is not null then coalesce(sent.note_at, sent.updated_at) end;

    -- What was said about a deleted day never gets in, whatever a phone sends.
    if sent.deleted_at is not null then
      sent.easier := null;
      sent.finished_at := null;
      sent.has_photo := false;
      sent.journey_id := null;
    end if;

    select * into saved from public.stretch_entries
    where user_id = me and id = sent.id;

    joined := public.stretch_join(sent, case when found then saved else sent end);
    joined.saved_at := saved.saved_at;
    continue when found and joined is not distinct from saved;

    insert into public.stretch_entries as old (
      user_id, id, challenge_id, day, source, status, journey_id, longer, longer_at,
      note, note_at, easier, has_photo, finished_at, deleted_at, cleared_at, updated_at, saved_at
    )
    values (
      me, joined.id, joined.challenge_id, joined.day, joined.source, joined.status,
      joined.journey_id, joined.longer, joined.longer_at, joined.note, joined.note_at,
      joined.easier, joined.has_photo, joined.finished_at, joined.deleted_at,
      joined.cleared_at, joined.updated_at, arrived
    )
    on conflict (user_id, id) do update set
      challenge_id = excluded.challenge_id,
      day = excluded.day,
      source = excluded.source,
      status = excluded.status,
      journey_id = excluded.journey_id,
      longer = excluded.longer,
      longer_at = excluded.longer_at,
      note = excluded.note,
      note_at = excluded.note_at,
      easier = excluded.easier,
      has_photo = excluded.has_photo,
      finished_at = excluded.finished_at,
      deleted_at = excluded.deleted_at,
      cleared_at = excluded.cleared_at,
      updated_at = excluded.updated_at,
      saved_at = excluded.saved_at;
  end loop;

  if profile is not null then
    insert into public.stretch_profiles as old (user_id, profile)
    values (me, profile)
    on conflict (user_id) do update
      set profile = public.stretch_join_settings(old.profile, excluded.profile);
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

revoke execute on function
  public.stretch_join(public.stretch_entries, public.stretch_entries),
  public.stretch_join_settings(jsonb, jsonb)
from public, anon, authenticated;
revoke execute on function public.stretch_push(jsonb, jsonb), public.stretch_pull(timestamptz, text) from public, anon;
grant execute on function public.stretch_push(jsonb, jsonb), public.stretch_pull(timestamptz, text) to authenticated;
