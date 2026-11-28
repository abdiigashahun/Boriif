-- 0002_roles_and_rls.sql
-- Role helper functions, anti-escalation triggers, and admin RLS policies on profiles.

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid();
$$;

create or replace function public.is_not_suspended()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select not is_suspended from public.profiles where id = auth.uid()),
    false
  );
$$;

create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select role in ('editor', 'admin') and not is_suspended
      from public.profiles
      where id = auth.uid()
    ),
    false
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select role = 'admin' and not is_suspended
      from public.profiles
      where id = auth.uid()
    ),
    false
  );
$$;

create or replace function public.guard_profile_sensitive_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  jwt_role text;
begin
  jwt_role := coalesce(current_setting('request.jwt.claim.role', true), '');

  -- Allow trusted server/service_role or internal SQL functions (e.g. triggers)
  if jwt_role = 'service_role' or current_user = 'postgres' then
    return new;
  end if;

  if new.approved_posts_count is distinct from old.approved_posts_count then
    raise exception 'approved_posts_count cannot be modified directly';
  end if;

  if (new.role is distinct from old.role or new.is_suspended is distinct from old.is_suspended)
     and not public.is_admin() then
    raise exception 'Only admins can change role or suspension status';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard_sensitive_columns on public.profiles;
create trigger profiles_guard_sensitive_columns
  before update on public.profiles
  for each row
  execute function public.guard_profile_sensitive_columns();

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id and public.is_not_suspended())
  with check (auth.uid() = id and public.is_not_suspended());

drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update"
  on public.profiles
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
