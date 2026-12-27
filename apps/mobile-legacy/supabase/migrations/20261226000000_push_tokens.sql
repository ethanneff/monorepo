create table public.push_tokens (
  token text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  updated_at timestamptz not null default now()
);
alter table public.push_tokens enable row level security;

create function public.save_push_token(new_token text) returns void
language sql security definer set search_path = '' as $$
  insert into public.push_tokens (token, user_id)
  values (new_token, auth.uid())
  on conflict (token) do update
    set user_id = excluded.user_id, updated_at = now();
$$;

create function public.remove_push_token(old_token text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_tokens
  where token = old_token and user_id = auth.uid();
$$;

revoke execute on function public.save_push_token(text), public.remove_push_token(text) from public, anon;
grant execute on function public.save_push_token(text), public.remove_push_token(text) to authenticated;
