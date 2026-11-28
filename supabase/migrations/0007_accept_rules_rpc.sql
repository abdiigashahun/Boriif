-- 0007_accept_rules_rpc.sql
-- Safe RPC for authenticated non-suspended users to accept community rules and unlock writer role.

create or replace function public.accept_community_rules()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid;
  user_suspended boolean;
begin
  uid := auth.uid();
  if uid is null then
    raise exception 'Authentication required';
  end if;

  select is_suspended into user_suspended
  from public.profiles
  where id = uid;

  if coalesce(user_suspended, true) then
    raise exception 'Suspended users cannot accept writer rules';
  end if;

  update public.profiles
  set
    accepted_rules_at = coalesce(accepted_rules_at, now()),
    role = case when role = 'reader' then 'writer'::public.user_role else role end
  where id = uid;
end;
$$;

revoke all on function public.accept_community_rules() from public;
grant execute on function public.accept_community_rules() to authenticated;
