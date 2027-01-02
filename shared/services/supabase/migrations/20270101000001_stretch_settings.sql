-- Settings were one JSON column. Now each has a column or a row of its own, so
-- the database checks them. What phones send and get stays the same.
--
-- The time next to a setting is when it last changed, by the person's phone. It
-- is empty for a setting that was never sent. One that was turned off has a time
-- and no value.
alter table public.stretch_profiles
  add column seed text check (length(seed) between 1 and 200),
  add column seed_at bigint,
  add column comfort smallint check (comfort between 1 and 3),
  add column comfort_at bigint,
  add column has_job boolean,
  add column has_job_at bigint,
  add column is_early boolean,
  add column is_early_at bigint,
  -- When they finished the first visit.
  add column finished_at bigint,
  add column finished_at_at bigint,
  add column remind_hour smallint check (remind_hour between 0 and 23),
  add column remind_minute smallint check (remind_minute between 0 and 59),
  add column remind_at bigint,
  add column journey_id text check (length(journey_id) between 1 and 100),
  add column journey_started_on date,
  add column journey_at bigint,
  -- How fast time went before they began, and on which day they said so.
  add column start_day date,
  add column start_pace smallint check (start_pace between 1 and 5),
  add column start_at bigint,
  add constraint values_have_times check (
    (seed is null or seed_at is not null)
    and (comfort is null or comfort_at is not null)
    and (has_job is null or has_job_at is not null)
    and (is_early is null or is_early_at is not null)
    and (finished_at is null or finished_at_at is not null)
    and (remind_hour is null or remind_at is not null)
    and (journey_id is null or journey_at is not null)
    and (start_day is null or start_at is not null)
  ),
  add constraint pairs_are_whole check (
    (remind_hour is null) = (remind_minute is null)
    and (journey_id is null) = (journey_started_on is null)
    and (start_day is null) = (start_pace is null)
  );

-- What someone likes, leaves out, or finds hard.
create table public.stretch_choices (
  user_id uuid not null references public.stretch_profiles (user_id) on delete cascade,
  kind text not null check (kind in ('exclusions', 'hard', 'interests')),
  choice text not null check (length(choice) between 1 and 50),
  -- One that was taken back stays, so other phones learn of it.
  is_chosen boolean not null,
  updated_at bigint not null,
  primary key (user_id, kind, choice)
);

-- How fast a week went, as answered on its day.
create table public.stretch_paces (
  user_id uuid not null references public.stretch_profiles (user_id) on delete cascade,
  day date not null,
  pace smallint check (pace between 1 and 5),
  updated_at bigint not null,
  primary key (user_id, day)
);

alter table public.stretch_choices enable row level security;
alter table public.stretch_paces enable row level security;
revoke all on public.stretch_choices, public.stretch_paces from public, anon, authenticated;
grant select on public.stretch_choices, public.stretch_paces to authenticated;
create policy "own rows" on public.stretch_choices for select to authenticated
  using (user_id = (select auth.uid()) and (select public.has_app_access('stretch')));
create policy "own rows" on public.stretch_paces for select to authenticated
  using (user_id = (select auth.uid()) and (select public.has_app_access('stretch')));

alter table public.stretch_entries
  add constraint known_source check (source in ('daily', 'errand', 'extra', 'first', 'journey')),
  add constraint known_status check (status in ('active', 'done', 'swapped'));

-- Puts a person's settings in their places: {"comfort": {"at": 5, "value": 2}}.
-- They replace what is there, so join them with it first.
create function public.stretch_save_settings(person uuid, settings jsonb) returns void
language plpgsql set search_path = '' as $$
begin
  -- Or a setting of a newer app would be lost without a word.
  if exists (
    select from jsonb_object_keys(settings) as key
    where key not in (
        'comfort', 'finishedAt', 'hasJob', 'isEarly', 'journey', 'paces.start', 'reminder', 'seed'
      )
      and key !~ '^(exclusions|hard|interests)\..+$'
      and key !~ '^paces\.\d{4}-\d{2}-\d{2}$'
  ) then
    raise exception 'Unknown setting';
  end if;

  insert into public.stretch_profiles (user_id) values (person) on conflict do nothing;
  update public.stretch_profiles set
    seed = settings -> 'seed' ->> 'value',
    seed_at = (settings -> 'seed' ->> 'at')::bigint,
    comfort = (settings -> 'comfort' ->> 'value')::smallint,
    comfort_at = (settings -> 'comfort' ->> 'at')::bigint,
    has_job = (settings -> 'hasJob' ->> 'value')::boolean,
    has_job_at = (settings -> 'hasJob' ->> 'at')::bigint,
    is_early = (settings -> 'isEarly' ->> 'value')::boolean,
    is_early_at = (settings -> 'isEarly' ->> 'at')::bigint,
    finished_at = (settings -> 'finishedAt' ->> 'value')::bigint,
    finished_at_at = (settings -> 'finishedAt' ->> 'at')::bigint,
    remind_hour = (settings #>> '{reminder,value,hour}')::smallint,
    remind_minute = (settings #>> '{reminder,value,minute}')::smallint,
    remind_at = (settings -> 'reminder' ->> 'at')::bigint,
    journey_id = settings #>> '{journey,value,id}',
    journey_started_on = (settings #>> '{journey,value,startedOn}')::date,
    journey_at = (settings -> 'journey' ->> 'at')::bigint,
    start_day = (settings #>> '{paces.start,value,day}')::date,
    start_pace = (settings #>> '{paces.start,value,pace}')::smallint,
    start_at = (settings -> 'paces.start' ->> 'at')::bigint
  where user_id = person;

  insert into public.stretch_choices as old (user_id, kind, choice, is_chosen, updated_at)
  select
    person, split_part(key, '.', 1), substr(key, strpos(key, '.') + 1),
    (value ->> 'value')::boolean, (value ->> 'at')::bigint
  from jsonb_each(settings)
  where key ~ '^(exclusions|hard|interests)\.'
  on conflict (user_id, kind, choice) do update
    set is_chosen = excluded.is_chosen, updated_at = excluded.updated_at
    where (old.is_chosen, old.updated_at) is distinct from (excluded.is_chosen, excluded.updated_at);

  insert into public.stretch_paces as old (user_id, day, pace, updated_at)
  select
    person, substr(key, 7)::date, (value ->> 'value')::smallint, (value ->> 'at')::bigint
  from jsonb_each(settings)
  where key ~ '^paces\.\d'
  on conflict (user_id, day) do update
    set pace = excluded.pace, updated_at = excluded.updated_at
    where (old.pace, old.updated_at) is distinct from (excluded.pace, excluded.updated_at);
end;
$$;

-- The person's settings, each with its time, as phones know them. Nothing when
-- they never sent any.
create function public.stretch_pull_settings() returns jsonb
language sql stable set search_path = '' as $$
  select (
    select coalesce(
      jsonb_object_agg(setting.key, jsonb_build_object('at', setting.at, 'value', setting.value)),
      '{}'
    )
    from (
      select known.*
      from (values
        ('comfort', profile.comfort_at, to_jsonb(profile.comfort)),
        ('finishedAt', profile.finished_at_at, to_jsonb(profile.finished_at)),
        ('hasJob', profile.has_job_at, to_jsonb(profile.has_job)),
        ('isEarly', profile.is_early_at, to_jsonb(profile.is_early)),
        ('seed', profile.seed_at, to_jsonb(profile.seed)),
        ('journey', profile.journey_at, case when profile.journey_id is not null then
          jsonb_build_object('id', profile.journey_id, 'startedOn', profile.journey_started_on) end),
        ('paces.start', profile.start_at, case when profile.start_day is not null then
          jsonb_build_object('day', profile.start_day, 'pace', profile.start_pace) end),
        ('reminder', profile.remind_at, case when profile.remind_hour is not null then
          jsonb_build_object('hour', profile.remind_hour, 'minute', profile.remind_minute) end)
      ) as known (key, at, value)
      where known.at is not null
      union all
      select kind || '.' || choice, updated_at, to_jsonb(is_chosen)
      from public.stretch_choices where user_id = profile.user_id
      union all
      select 'paces.' || day, updated_at, to_jsonb(pace)
      from public.stretch_paces where user_id = profile.user_id
    ) as setting
  )
  from public.stretch_profiles as profile
  where profile.user_id = auth.uid();
$$;

-- Moves what is there, and lets go of the column.
alter table public.stretch_profiles alter column profile drop not null;
select public.stretch_save_settings(user_id, profile) from public.stretch_profiles;
alter table public.stretch_profiles drop column profile;

-- Saves days and settings, each joined with what is there. Only what changes
-- gets a new time of arrival, so phones never fetch the same thing again.
create or replace function public.stretch_push(entries jsonb, profile jsonb default null) returns void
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
    perform public.stretch_save_settings(
      me,
      public.stretch_join_settings(coalesce(public.stretch_pull_settings(), '{}'), profile)
    );
  end if;
end;
$$;

revoke execute on function public.stretch_save_settings(uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.stretch_pull_settings() from public, anon;
grant execute on function public.stretch_pull_settings() to authenticated;
