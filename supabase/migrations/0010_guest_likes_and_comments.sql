-- 0010_guest_likes_and_comments.sql
-- Allow guest (unauthenticated) likes and comments tracked by visitor id and optional guest name.

alter table public.post_likes
  add column if not exists id uuid not null default gen_random_uuid();

alter table public.post_likes
  drop constraint if exists post_likes_pkey;

alter table public.post_likes
  add constraint post_likes_pkey primary key (id);

alter table public.post_likes
  alter column user_id drop not null;

alter table public.post_likes
  add column if not exists guest_id text;

create unique index if not exists post_likes_post_user_unique_idx
  on public.post_likes (post_id, user_id)
  where user_id is not null;

create unique index if not exists post_likes_post_guest_unique_idx
  on public.post_likes (post_id, guest_id)
  where guest_id is not null;

alter table public.post_likes
  drop constraint if exists post_likes_actor_check;

alter table public.post_likes
  add constraint post_likes_actor_check check (
    (user_id is not null and guest_id is null)
    or (user_id is null and guest_id is not null)
  );

alter table public.comments
  alter column author_id drop not null;

alter table public.comments
  add column if not exists guest_name text,
  add column if not exists guest_id text;

alter table public.comments
  drop constraint if exists comments_guest_name_len;

alter table public.comments
  add constraint comments_guest_name_len check (
    guest_name is null or char_length(trim(guest_name)) <= 60
  );

create index if not exists comments_guest_created_idx
  on public.comments (guest_id, created_at desc)
  where guest_id is not null;
