-- One login works in every app. This records which apps each person can use.
create table public.apps (id text primary key);
insert into public.apps (id) values ('legacy'), ('mindloop'), ('stretch');

-- An app's own tables reference this, so leaving the app deletes their rows.
create table public.app_access (
  user_id uuid not null references auth.users (id) on delete cascade,
  app text not null references public.apps (id),
  created_at timestamptz not null default now(),
  -- Set this to block one person from one app.
  revoked_at timestamptz,
  primary key (user_id, app)
);

-- No policies: apps can only use the functions below.
alter table public.apps enable row level security;
alter table public.app_access enable row level security;

create function public.has_app_access(app_id text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.app_access
    where user_id = auth.uid() and app = app_id and revoked_at is null
  );
$$;

-- Gives the signed-in person access, unless it was revoked. Returns whether they have it.
create function public.join_app(app_id text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.app_access (user_id, app)
  values (auth.uid(), app_id)
  on conflict do nothing;
  return public.has_app_access(app_id);
end;
$$;

-- Deletes the person's access and data in one app. Returns whether another app
-- still needs their login. A revoked person can't leave, or they could rejoin.
create function public.leave_app(app_id text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.app_access
  where user_id = auth.uid() and app = app_id and revoked_at is null;
  if exists (
    select from public.app_access where user_id = auth.uid() and app = app_id
  ) then
    raise exception 'Access to this app was revoked';
  end if;
  return exists (select from public.app_access where user_id = auth.uid());
end;
$$;

revoke execute on function public.has_app_access(text), public.join_app(text), public.leave_app(text) from public, anon;
grant execute on function public.has_app_access(text), public.join_app(text), public.leave_app(text) to authenticated;
