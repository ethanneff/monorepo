create table public.push_tokens (
  token text primary key,
  app text not null,
  user_id uuid not null,
  updated_at timestamptz not null default now(),
  foreign key (user_id, app) references public.app_access (user_id, app) on delete cascade
);
alter table public.push_tokens enable row level security;

create function public.save_push_token(new_token text, app_id text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_app_access(app_id) then
    raise exception 'No access to this app';
  end if;
  insert into public.push_tokens (token, app, user_id)
  values (new_token, app_id, auth.uid())
  on conflict (token) do update
    set app = excluded.app, user_id = excluded.user_id, updated_at = now();
end;
$$;

create function public.remove_push_token(old_token text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_tokens
  where token = old_token and user_id = auth.uid();
$$;

revoke execute on function public.save_push_token(text, text), public.remove_push_token(text) from public, anon;
grant execute on function public.save_push_token(text, text), public.remove_push_token(text) to authenticated;
