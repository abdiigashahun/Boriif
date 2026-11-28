-- 0005_comments_and_likes.sql
-- Post likes and one-level threaded comments with RLS and depth enforcement.

create table if not exists public.post_likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create index if not exists post_likes_post_idx on public.post_likes (post_id);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  body text not null,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint comments_body_len check (char_length(trim(body)) between 1 and 1500)
);

create index if not exists comments_post_created_idx
  on public.comments (post_id, created_at asc);
create index if not exists comments_parent_idx
  on public.comments (parent_id);

drop trigger if exists comments_set_updated_at on public.comments;
create trigger comments_set_updated_at
  before update on public.comments
  for each row
  execute function public.set_updated_at();

create or replace function public.enforce_comment_one_level_depth()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  parent_post_id uuid;
  parent_parent_id uuid;
begin
  if new.parent_id is null then
    return new;
  end if;

  select post_id, parent_id
    into parent_post_id, parent_parent_id
  from public.comments
  where id = new.parent_id;

  if parent_post_id is null then
    raise exception 'Parent comment not found';
  end if;

  if parent_post_id <> new.post_id then
    raise exception 'Parent comment belongs to a different post';
  end if;

  if parent_parent_id is not null then
    raise exception 'Replies are limited to one level';
  end if;

  return new;
end;
$$;

drop trigger if exists comments_enforce_one_level on public.comments;
create trigger comments_enforce_one_level
  before insert on public.comments
  for each row
  execute function public.enforce_comment_one_level_depth();

alter table public.post_likes enable row level security;
alter table public.comments enable row level security;

drop policy if exists "post_likes_select_public" on public.post_likes;
create policy "post_likes_select_public"
  on public.post_likes
  for select
  using (true);

drop policy if exists "post_likes_insert_own" on public.post_likes;
create policy "post_likes_insert_own"
  on public.post_likes
  for insert
  to authenticated
  with check (user_id = auth.uid() and public.is_not_suspended());

drop policy if exists "post_likes_delete_own" on public.post_likes;
create policy "post_likes_delete_own"
  on public.post_likes
  for delete
  to authenticated
  using (user_id = auth.uid() and public.is_not_suspended());

drop policy if exists "comments_select_policy" on public.comments;
create policy "comments_select_policy"
  on public.comments
  for select
  using (
    not is_hidden
    or author_id = auth.uid()
    or public.is_moderator()
  );

drop policy if exists "comments_insert_own" on public.comments;
create policy "comments_insert_own"
  on public.comments
  for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and public.is_not_suspended()
    and exists (
      select 1
      from public.posts p
      where p.id = post_id
        and p.status = 'published'
        and not p.is_hidden
    )
  );

drop policy if exists "comments_update_moderator" on public.comments;
create policy "comments_update_moderator"
  on public.comments
  for update
  to authenticated
  using (public.is_moderator())
  with check (public.is_moderator());

drop policy if exists "comments_delete_own_or_moderator" on public.comments;
create policy "comments_delete_own_or_moderator"
  on public.comments
  for delete
  to authenticated
  using (
    (author_id = auth.uid() and public.is_not_suspended())
    or public.is_moderator()
  );
