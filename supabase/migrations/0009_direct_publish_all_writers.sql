-- 0009_direct_publish_all_writers.sql
-- Allow any non-suspended writer (with accepted rules), editor, or admin to publish directly.

create or replace function public.enforce_post_publishing_workflow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  jwt_role text;
  author_role public.user_role;
  author_suspended boolean;
  author_accepted_rules timestamptz;
begin
  jwt_role := coalesce(current_setting('request.jwt.claim.role', true), '');

  if new.status = 'published' then
    new.published_at := coalesce(new.published_at, now());
    new.rejection_reason := null;
  elsif new.status = 'pending' then
    new.rejection_reason := null;
  end if;

  if jwt_role = 'service_role' or current_user = 'postgres' then
    if new.status = 'published' then
      new.was_ever_approved := true;
    end if;
    return new;
  end if;

  if new.status = 'rejected' then
    if not public.is_moderator() then
      raise exception 'Only editors or admins can reject posts';
    end if;
    if nullif(trim(coalesce(new.rejection_reason, '')), '') is null then
      raise exception 'Rejection reason is required';
    end if;
  end if;

  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    select role, is_suspended, accepted_rules_at
      into author_role, author_suspended, author_accepted_rules
    from public.profiles
    where id = new.author_id;

    if not public.is_moderator() then
      if author_suspended or author_role is null then
        raise exception 'Author cannot publish';
      end if;
      if author_role not in ('writer', 'editor', 'admin') or author_accepted_rules is null then
        raise exception 'Writers must accept community rules before publishing';
      end if;
    end if;

    new.was_ever_approved := true;
  end if;

  return new;
end;
$$;
