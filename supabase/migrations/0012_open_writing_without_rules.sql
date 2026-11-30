-- 0012_open_writing_without_rules.sql
-- Allow any authenticated, non-suspended user to write drafts and publish directly
-- without forcing prior /rules acceptance.

drop policy if exists "posts_insert_writer" on public.posts;
create policy "posts_insert_writer"
  on public.posts
  for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and public.is_not_suspended()
  );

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
    select role, is_suspended
      into author_role, author_suspended
    from public.profiles
    where id = new.author_id;

    if not public.is_moderator() then
      if author_suspended or author_role is null then
        raise exception 'Author cannot publish';
      end if;
    end if;

    new.was_ever_approved := true;
  end if;

  return new;
end;
$$;
