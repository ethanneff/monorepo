insert into public.apps (id) values ('perfectday');

-- Whether these are fields of a record, each with the time it last changed:
-- {"name": {"at": 1798800000000, "value": "Morning"}}
create function public.perfectday_is_fields(fields jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(fields) = 'object' then not exists (
    select from jsonb_each(fields) as field
    where case when jsonb_typeof(field.value) = 'object' then
      not field.value ? 'value'
      or coalesce(jsonb_typeof(field.value -> 'at'), '') <> 'number'
      or (field.value ->> 'at') !~ '^\d{1,15}$'
    else true end
  ) else false end;
$$;

-- What Best Day Yet backs up: blocks, a block on one day, days, reviews, and
-- settings. The app decides what fields a record has, so a new one needs no
-- change here.
create table public.perfectday_records (
  user_id uuid not null,
  app text not null generated always as ('perfectday') stored,
  -- Made on the phone. It says what the record is, such as "block:morning".
  id text not null check (id ~ '^[a-z]+:.{1,100}$'),
  fields jsonb not null check (public.perfectday_is_fields(fields)),
  -- When it arrived here. Phones ask for what arrived since they last looked.
  saved_at timestamptz not null,
  primary key (user_id, id),
  constraint is_small check (octet_length(fields::text) <= 32768),
  foreign key (user_id, app) references public.app_access (user_id, app) on delete cascade
);
create index perfectday_records_saved on public.perfectday_records (user_id, saved_at, id);

alter table public.perfectday_records enable row level security;

-- Phones write only through `perfectday_push`, so an old change can't replace a
-- new one.
revoke all on public.perfectday_records from public, anon, authenticated;
grant select on public.perfectday_records to authenticated;

create policy "own rows" on public.perfectday_records for select to authenticated
  using (user_id = (select auth.uid()) and (select public.has_app_access('perfectday')));

-- Joins a change with what is saved, field by field. The latest change wins. At
-- the same moment the saved one stays, and phones take it over theirs, so all of
-- them end up with what is here.
create function public.perfectday_join(saved jsonb, sent jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select saved || coalesce(jsonb_object_agg(field.key, field.value), '{}')
  from jsonb_each(sent) as field
  where not saved ? field.key
    or (field.value ->> 'at')::bigint > (saved -> field.key ->> 'at')::bigint;
$$;

-- Saves records, each joined with what is there. Only what changes gets a new
-- time of arrival, so phones never fetch the same thing again.
create function public.perfectday_push(records jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  arrived timestamptz;
  sent record;
  saved jsonb;
  joined jsonb;
begin
  if not public.has_app_access('perfectday') then
    raise exception 'No access to this app';
  end if;
  if jsonb_array_length(records) > 500 then
    raise exception 'Too many records';
  end if;

  -- One push at a time for each person. Otherwise a slow one could show up with
  -- a time that their other phone has already passed.
  perform pg_advisory_xact_lock(hashtextextended('perfectday_push ' || me, 0));

  -- Always later than what is here, also when the server's clock steps back.
  select greatest(clock_timestamp(), max(saved_at) + interval '1 microsecond')
  into arrived
  from public.perfectday_records
  where user_id = me;

  for sent in
    select item ->> 'id' as id, item -> 'fields' as fields
    from jsonb_array_elements(records) as item
  loop
    if not coalesce(public.perfectday_is_fields(sent.fields), false) then
      raise exception 'Not a record';
    end if;

    select fields into saved from public.perfectday_records
    where user_id = me and id = sent.id;

    joined := case when found then public.perfectday_join(saved, sent.fields) else sent.fields end;
    continue when joined = saved;

    insert into public.perfectday_records (user_id, id, fields, saved_at)
    values (me, sent.id, joined, arrived)
    on conflict (user_id, id) do update
      set fields = excluded.fields, saved_at = excluded.saved_at;
  end loop;
end;
$$;

-- What arrived after a record the phone has seen, oldest first, 500 at a time.
create function public.perfectday_pull(after_time timestamptz, after_id text)
returns setof public.perfectday_records
language sql stable set search_path = '' as $$
  select * from public.perfectday_records
  where user_id = auth.uid() and (saved_at, id) > (after_time, after_id)
  order by saved_at, id
  limit 500;
$$;

revoke execute on function
  public.perfectday_is_fields(jsonb),
  public.perfectday_join(jsonb, jsonb)
from public, anon, authenticated;
revoke execute on function
  public.perfectday_push(jsonb),
  public.perfectday_pull(timestamptz, text)
from public, anon;
grant execute on function
  public.perfectday_push(jsonb),
  public.perfectday_pull(timestamptz, text)
to authenticated;
