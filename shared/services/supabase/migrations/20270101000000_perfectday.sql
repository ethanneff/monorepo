insert into public.apps (id) values ('perfectday');

-- Counts pushes. Everything that a push changed gets its number, and a phone
-- asks for what has a higher one than it saw.
create sequence public.perfectday_revisions;
revoke all on sequence public.perfectday_revisions from public, anon, authenticated;

-- In every table, `updated_at` is when the person changed the row, by their
-- phone's clock. The newest change of a row wins.

create table public.perfectday_profiles (
  user_id uuid primary key,
  app text not null generated always as ('perfectday') stored,
  pet_name text not null check (length(pet_name) between 1 and 100),
  has_pet boolean not null,
  -- Someone who said "not yet" to a new block is asked again from this day.
  next_block_from date,
  updated_at timestamptz not null,
  revision bigint not null,
  foreign key (user_id, app) references public.app_access (user_id, app) on delete cascade
);

create table public.perfectday_blocks (
  user_id uuid not null,
  app text not null generated always as ('perfectday') stored,
  -- From the app's library, such as "morning", or made on the phone.
  id text not null check (length(id) between 1 and 100),
  -- These are empty when the library's own text applies.
  name text check (length(name) between 1 and 200),
  starts_when text check (length(starts_when) between 1 and 200),
  -- Why the person does it, in their words.
  why text check (length(why) between 1 and 1000),
  remind_at time,
  position smallint not null,
  state text not null check (state in ('learning', 'learned', 'paused', 'removed')),
  started_on date not null,
  updated_at timestamptz not null,
  revision bigint not null,
  primary key (user_id, id),
  -- It stays for the days it was done, but nothing the person wrote does.
  constraint removed_says_nothing check (
    state <> 'removed' or num_nonnulls(name, starts_when, why, remind_at) = 0
  ),
  foreign key (user_id, app) references public.app_access (user_id, app) on delete cascade
);

create table public.perfectday_steps (
  user_id uuid not null,
  id text not null check (length(id) between 1 and 100),
  block_id text not null,
  name text check (length(name) between 1 and 200),
  why text check (length(why) between 1 and 1000),
  position smallint not null,
  is_core boolean not null,
  state text not null check (state in ('waiting', 'active', 'removed')),
  updated_at timestamptz not null,
  revision bigint not null,
  primary key (user_id, id),
  constraint removed_says_nothing check (
    state <> 'removed' or num_nonnulls(name, why) = 0
  ),
  foreign key (user_id, block_id) references public.perfectday_blocks (user_id, id) on delete cascade
);
create index perfectday_steps_block on public.perfectday_steps (user_id, block_id);

-- Each step that was in use on a day its block was started, ticked or not. Done
-- days, levels, free skips, and what needs a look are all counted from these.
create table public.perfectday_ticks (
  user_id uuid not null,
  step_id text not null,
  day date not null,
  is_done boolean not null,
  -- Whether the block needed it that day. The step itself can change later.
  was_core boolean not null,
  updated_at timestamptz not null,
  revision bigint not null,
  primary key (user_id, step_id, day),
  foreign key (user_id, step_id) references public.perfectday_steps (user_id, id) on delete cascade
);

create table public.perfectday_reviews (
  user_id uuid not null,
  app text not null generated always as ('perfectday') stored,
  -- The Monday of the week it looks back on.
  week date not null check (extract(isodow from week) = 1),
  finished_at timestamptz,
  updated_at timestamptz not null,
  revision bigint not null,
  primary key (user_id, week),
  foreign key (user_id, app) references public.app_access (user_id, app) on delete cascade
);

-- What the person picked for a block in a review.
create table public.perfectday_review_choices (
  user_id uuid not null,
  week date not null,
  block_id text not null,
  choice text not null check (
    choice in ('keep', 'add_step', 'remove_step', 'move_step_first', 'change_start', 'core_only')
  ),
  -- The step it is about.
  step_id text,
  updated_at timestamptz not null,
  revision bigint not null,
  primary key (user_id, week, block_id),
  constraint names_its_step check (
    (choice in ('add_step', 'remove_step', 'move_step_first')) = (step_id is not null)
  ),
  foreign key (user_id, week) references public.perfectday_reviews (user_id, week) on delete cascade,
  foreign key (user_id, block_id) references public.perfectday_blocks (user_id, id) on delete cascade,
  foreign key (user_id, step_id) references public.perfectday_steps (user_id, id) on delete cascade
);
create index perfectday_review_choices_block on public.perfectday_review_choices (user_id, block_id);
create index perfectday_review_choices_step on public.perfectday_review_choices (user_id, step_id);

-- For phones that ask what is new.
create index perfectday_blocks_revision on public.perfectday_blocks (user_id, revision);
create index perfectday_steps_revision on public.perfectday_steps (user_id, revision);
create index perfectday_ticks_revision on public.perfectday_ticks (user_id, revision);
create index perfectday_reviews_revision on public.perfectday_reviews (user_id, revision);
create index perfectday_review_choices_revision on public.perfectday_review_choices (user_id, revision);

alter table public.perfectday_profiles enable row level security;
alter table public.perfectday_blocks enable row level security;
alter table public.perfectday_steps enable row level security;
alter table public.perfectday_ticks enable row level security;
alter table public.perfectday_reviews enable row level security;
alter table public.perfectday_review_choices enable row level security;

-- Phones write only through `perfectday_push`, so an old change can't replace a
-- new one.
revoke all on
  public.perfectday_profiles, public.perfectday_blocks, public.perfectday_steps,
  public.perfectday_ticks, public.perfectday_reviews, public.perfectday_review_choices
from public, anon, authenticated;
grant select on
  public.perfectday_profiles, public.perfectday_blocks, public.perfectday_steps,
  public.perfectday_ticks, public.perfectday_reviews, public.perfectday_review_choices
to authenticated;

create policy "own rows" on public.perfectday_profiles for select to authenticated
  using (user_id = (select auth.uid()) and (select public.has_app_access('perfectday')));
create policy "own rows" on public.perfectday_blocks for select to authenticated
  using (user_id = (select auth.uid()) and (select public.has_app_access('perfectday')));
create policy "own rows" on public.perfectday_steps for select to authenticated
  using (user_id = (select auth.uid()) and (select public.has_app_access('perfectday')));
create policy "own rows" on public.perfectday_ticks for select to authenticated
  using (user_id = (select auth.uid()) and (select public.has_app_access('perfectday')));
create policy "own rows" on public.perfectday_reviews for select to authenticated
  using (user_id = (select auth.uid()) and (select public.has_app_access('perfectday')));
create policy "own rows" on public.perfectday_review_choices for select to authenticated
  using (user_id = (select auth.uid()) and (select public.has_app_access('perfectday')));

-- Saves rows, named by table: {"blocks": [...], "steps": [...]}. A row that is
-- older than the saved one changes nothing. At the same moment the saved one
-- stays, and phones take it over theirs, so all of them end up with what is here.
create function public.perfectday_push(changes jsonb) returns void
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
    (user_id, id, name, starts_when, why, remind_at, position, state, started_on, updated_at, revision)
  select distinct on (id)
    me, id, name, starts_when, why, remind_at, position, state, started_on, updated_at, this_push
  from jsonb_populate_recordset(null::public.perfectday_blocks, changes -> 'blocks')
  order by id, updated_at desc
  on conflict (user_id, id) do update set
    name = excluded.name, starts_when = excluded.starts_when, why = excluded.why,
    remind_at = excluded.remind_at, position = excluded.position, state = excluded.state,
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

-- What changed after a push the phone has seen, by table, with the number to ask
-- from next. It gives whole pushes until there are 500 rows, so a step never
-- comes before its block.
create function public.perfectday_pull(after_revision bigint) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  me uuid := auth.uid();
  last_here bigint;
  upto bigint;
begin
  select max(push.revision), max(push.revision) filter (where push.rows_before < 500)
  into last_here, upto
  from (
    select
      changed.revision,
      sum(count(*)) over (order by changed.revision) - count(*) as rows_before
    from (
      select revision from public.perfectday_profiles where user_id = me and revision > after_revision
      union all
      select revision from public.perfectday_blocks where user_id = me and revision > after_revision
      union all
      select revision from public.perfectday_steps where user_id = me and revision > after_revision
      union all
      select revision from public.perfectday_ticks where user_id = me and revision > after_revision
      union all
      select revision from public.perfectday_reviews where user_id = me and revision > after_revision
      union all
      select revision from public.perfectday_review_choices where user_id = me and revision > after_revision
    ) as changed
    group by changed.revision
  ) as push;

  return jsonb_build_object(
    'revision', coalesce(upto, after_revision),
    'is_last', upto is not distinct from last_here,
    'profiles', (
      select coalesce(jsonb_agg(to_jsonb(item) - '{app,revision,user_id}'::text[]), '[]')
      from public.perfectday_profiles as item
      where user_id = me and revision > after_revision and revision <= upto
    ),
    'blocks', (
      select coalesce(jsonb_agg(to_jsonb(item) - '{app,revision,user_id}'::text[] order by id), '[]')
      from public.perfectday_blocks as item
      where user_id = me and revision > after_revision and revision <= upto
    ),
    'steps', (
      select coalesce(jsonb_agg(to_jsonb(item) - '{revision,user_id}'::text[] order by id), '[]')
      from public.perfectday_steps as item
      where user_id = me and revision > after_revision and revision <= upto
    ),
    'ticks', (
      select coalesce(jsonb_agg(to_jsonb(item) - '{revision,user_id}'::text[] order by day, step_id), '[]')
      from public.perfectday_ticks as item
      where user_id = me and revision > after_revision and revision <= upto
    ),
    'reviews', (
      select coalesce(jsonb_agg(to_jsonb(item) - '{app,revision,user_id}'::text[] order by week), '[]')
      from public.perfectday_reviews as item
      where user_id = me and revision > after_revision and revision <= upto
    ),
    'review_choices', (
      select coalesce(jsonb_agg(to_jsonb(item) - '{revision,user_id}'::text[] order by week, block_id), '[]')
      from public.perfectday_review_choices as item
      where user_id = me and revision > after_revision and revision <= upto
    )
  );
end;
$$;

revoke execute on function public.perfectday_push(jsonb), public.perfectday_pull(bigint) from public, anon;
grant execute on function public.perfectday_push(jsonb), public.perfectday_pull(bigint) to authenticated;
