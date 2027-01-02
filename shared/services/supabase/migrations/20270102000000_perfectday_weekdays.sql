-- A block can be for certain days of the week, such as a gym block on Monday and
-- Thursday. Empty means what the app's library says, or every day.
alter table public.perfectday_blocks
  add column weekdays smallint[] check (
    cardinality(weekdays) between 1 and 7 and weekdays <@ '{0,1,2,3,4,5,6}'::smallint[]
  );

-- The same as before, with the new column.
create or replace function public.perfectday_push(changes jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  this_push bigint;
begin
  if not public.has_app_access('perfectday') then
    raise exception 'No access to this app';
  end if;
  -- Or what a newer app sends would be lost without a word.
  if changes - '{profiles,blocks,steps,ticks,reviews,review_choices}'::text[] <> '{}' then
    raise exception 'Unknown table';
  end if;
  if (
    select sum(jsonb_array_length(part.value)) > 500 from jsonb_each(changes) as part
  ) then
    raise exception 'Too many rows';
  end if;

  -- One push at a time for each person. Otherwise a slow one could show up with
  -- a number that their other phone has already passed.
  perform pg_advisory_xact_lock(hashtextextended('perfectday_push ' || me, 0));
  this_push := nextval('public.perfectday_revisions');

  insert into public.perfectday_profiles as old
    (user_id, pet_name, has_pet, next_block_from, updated_at, revision)
  select distinct on (me) me, pet_name, has_pet, next_block_from, updated_at, this_push
  from jsonb_populate_recordset(null::public.perfectday_profiles, changes -> 'profiles')
  order by me, updated_at desc
  on conflict (user_id) do update set
    pet_name = excluded.pet_name, has_pet = excluded.has_pet,
    next_block_from = excluded.next_block_from,
    updated_at = excluded.updated_at, revision = excluded.revision
  where excluded.updated_at > old.updated_at;

  insert into public.perfectday_blocks as old
    (user_id, id, name, starts_when, why, remind_at, weekdays, position, state, started_on, updated_at, revision)
  select distinct on (id)
    me, id, name, starts_when, why, remind_at, weekdays, position, state, started_on, updated_at, this_push
  from jsonb_populate_recordset(null::public.perfectday_blocks, changes -> 'blocks')
  order by id, updated_at desc
  on conflict (user_id, id) do update set
    name = excluded.name, starts_when = excluded.starts_when, why = excluded.why,
    remind_at = excluded.remind_at, weekdays = excluded.weekdays, position = excluded.position, state = excluded.state,
    started_on = excluded.started_on,
    updated_at = excluded.updated_at, revision = excluded.revision
  where excluded.updated_at > old.updated_at;

  insert into public.perfectday_steps as old
    (user_id, id, block_id, name, why, position, is_core, state, updated_at, revision)
  select distinct on (id)
    me, id, block_id, name, why, position, is_core, state, updated_at, this_push
  from jsonb_populate_recordset(null::public.perfectday_steps, changes -> 'steps')
  order by id, updated_at desc
  on conflict (user_id, id) do update set
    block_id = excluded.block_id, name = excluded.name, why = excluded.why,
    position = excluded.position, is_core = excluded.is_core, state = excluded.state,
    updated_at = excluded.updated_at, revision = excluded.revision
  where excluded.updated_at > old.updated_at;

  insert into public.perfectday_ticks as old
    (user_id, step_id, day, is_done, was_core, updated_at, revision)
  select distinct on (step_id, day)
    me, step_id, day, is_done, was_core, updated_at, this_push
  from jsonb_populate_recordset(null::public.perfectday_ticks, changes -> 'ticks')
  order by step_id, day, updated_at desc
  on conflict (user_id, step_id, day) do update set
    is_done = excluded.is_done, was_core = excluded.was_core,
    updated_at = excluded.updated_at, revision = excluded.revision
  where excluded.updated_at > old.updated_at;

  insert into public.perfectday_reviews as old
    (user_id, week, finished_at, updated_at, revision)
  select distinct on (week) me, week, finished_at, updated_at, this_push
  from jsonb_populate_recordset(null::public.perfectday_reviews, changes -> 'reviews')
  order by week, updated_at desc
  on conflict (user_id, week) do update set
    finished_at = excluded.finished_at,
    updated_at = excluded.updated_at, revision = excluded.revision
  where excluded.updated_at > old.updated_at;

  insert into public.perfectday_review_choices as old
    (user_id, week, block_id, choice, step_id, updated_at, revision)
  select distinct on (week, block_id)
    me, week, block_id, choice, step_id, updated_at, this_push
  from jsonb_populate_recordset(null::public.perfectday_review_choices, changes -> 'review_choices')
  order by week, block_id, updated_at desc
  on conflict (user_id, week, block_id) do update set
    choice = excluded.choice, step_id = excluded.step_id,
    updated_at = excluded.updated_at, revision = excluded.revision
  where excluded.updated_at > old.updated_at;
end;
$$;
