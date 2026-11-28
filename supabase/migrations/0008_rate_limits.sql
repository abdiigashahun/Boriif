-- 0008_rate_limits.sql
-- Database-backed sliding-window rate limit events for serverless durability.

create table if not exists public.rate_limit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  action text not null,
  created_at timestamptz not null default now()
);

create index if not exists rate_limit_events_lookup_idx
  on public.rate_limit_events (user_id, action, created_at desc);

alter table public.rate_limit_events enable row level security;

create or replace function public.consume_rate_limit(
  p_action text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid;
  recent_count integer;
begin
  uid := auth.uid();
  if uid is null then
    return false;
  end if;

  delete from public.rate_limit_events
  where user_id = uid
    and action = p_action
    and created_at < now() - make_interval(secs => p_window_seconds);

  select count(*) into recent_count
  from public.rate_limit_events
  where user_id = uid
    and action = p_action
    and created_at >= now() - make_interval(secs => p_window_seconds);

  if recent_count >= p_limit then
    return false;
  end if;

  insert into public.rate_limit_events (user_id, action)
  values (uid, p_action);

  return true;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public;
grant execute on function public.consume_rate_limit(text, integer, integer) to authenticated;
