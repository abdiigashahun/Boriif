-- 0004_publishing_workflow.sql
-- Server-enforced publishing workflow, approval tracking, and rejection reasons.

alter table public.posts
  add column if not exists was_ever_approved boolean not null default false;

create or replace function public.enforce_post_publishing_workflow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  jwt_role text;
  author_role public.user_role;
  author_approved_count integer;
  author_suspended boolean;
begin
  jwt_role := coalesce(current_setting('request.jwt.claim.role', true), '');

  -- Ensure published_at and was_ever_approved are managed consistently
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
    select role, approved_posts_count, is_suspended
      into author_role, author_approved_count, author_suspended
    from public.profiles
    where id = new.author_id;

    if not public.is_moderator() then
      if author_suspended or author_role is null then
        raise exception 'Author cannot publish';
      end if;
      if author_role not in ('editor', 'admin') and coalesce(author_approved_count, 0) < 3 then
        raise exception 'Writers must have at least 3 approved posts to publish directly';
      end if;
    end if;

    new.was_ever_approved := true;
  end if;

  return new;
end;
$$;

drop trigger if exists posts_enforce_workflow on public.posts;
create trigger posts_enforce_workflow
  before insert or update on public.posts
  for each row
  execute function public.enforce_post_publishing_workflow();

create or replace function public.sync_author_approved_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.was_ever_approved = true and (tg_op = 'INSERT' or old.was_ever_approved = false) then
    update public.profiles
    set approved_posts_count = approved_posts_count + 1
    where id = new.author_id;
  end if;
  return new;
end;
$$;

drop trigger if exists posts_sync_approved_count on public.posts;
create trigger posts_sync_approved_count
  after insert or update on public.posts
  for each row
  execute function public.sync_author_approved_count();
