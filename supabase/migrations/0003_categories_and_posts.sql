-- 0003_categories_and_posts.sql
-- Categories, posts table, post_status enum, RLS policies, and post-covers storage bucket.

do $$
begin
  if not exists (select 1 from pg_type where typname = 'post_status') then
    create type public.post_status as enum ('draft', 'pending', 'published', 'rejected');
  end if;
end
$$;

create table if not exists public.categories (
  slug text primary key,
  name_om text not null,
  description_om text not null,
  sort_order integer not null default 0
);

insert into public.categories (slug, name_om, description_om, sort_order) values
  ('saayinsii', 'Saayinsii', 'Qorannoo uumamaa, fiiziksii, baayoloojii fi hubannoo saayinsaawaa.', 1),
  ('seenaa', 'Seenaa', 'Seenaa Oromoo, Afrikaa fi addunyaa, akkasumas hambaa aadaa.', 2),
  ('falaasama', 'Falaasama', 'Yaada gadi fagoo, loojikii, naamusa fi gaaffilee jireenyaa.', 3),
  ('teeknooloojii', 'Teeknooloojii', 'Koodii, AI, injinariingii fi kalaqa dijitaalaa.', 4),
  ('barnoota-fi-jireenya', 'Barnoota fi Jireenya', 'Tooftaa barumsaa, ogummaa, fayyaa sammuu fi guddina dhuunfaa.', 5),
  ('yaada', 'Yaada', 'Marii banaa, ilaalcha hawaasaa fi yaada haaraa.', 6)
on conflict (slug) do nothing;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  category_slug text not null references public.categories (slug),
  title text not null,
  slug text unique not null,
  excerpt text not null default '',
  content_html text not null default '',
  cover_image_url text,
  tags text[] not null default '{}',
  sources text[] not null default '{}',
  status public.post_status not null default 'draft',
  is_featured boolean not null default false,
  is_hidden boolean not null default false,
  rejection_reason text,
  reading_time_minutes integer not null default 1,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posts_title_len check (char_length(title) <= 160),
  constraint posts_excerpt_len check (char_length(excerpt) <= 400)
);

create index if not exists posts_status_published_idx
  on public.posts (status, published_at desc);
create index if not exists posts_category_status_idx
  on public.posts (category_slug, status);
create index if not exists posts_author_updated_idx
  on public.posts (author_id, updated_at desc);

drop trigger if exists posts_set_updated_at on public.posts;
create trigger posts_set_updated_at
  before update on public.posts
  for each row
  execute function public.set_updated_at();

alter table public.categories enable row level security;
alter table public.posts enable row level security;

drop policy if exists "categories_select_public" on public.categories;
create policy "categories_select_public"
  on public.categories
  for select
  using (true);

drop policy if exists "posts_select_policy" on public.posts;
create policy "posts_select_policy"
  on public.posts
  for select
  using (
    (status = 'published' and not is_hidden)
    or author_id = auth.uid()
    or public.is_moderator()
  );

drop policy if exists "posts_insert_writer" on public.posts;
create policy "posts_insert_writer"
  on public.posts
  for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and public.is_not_suspended()
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.role in ('writer', 'editor', 'admin')
        and p.accepted_rules_at is not null
    )
  );

drop policy if exists "posts_update_own" on public.posts;
create policy "posts_update_own"
  on public.posts
  for update
  to authenticated
  using (author_id = auth.uid() and public.is_not_suspended())
  with check (author_id = auth.uid() and public.is_not_suspended());

drop policy if exists "posts_update_moderator" on public.posts;
create policy "posts_update_moderator"
  on public.posts
  for update
  to authenticated
  using (public.is_moderator())
  with check (public.is_moderator());

drop policy if exists "posts_delete_own_or_moderator" on public.posts;
create policy "posts_delete_own_or_moderator"
  on public.posts
  for delete
  to authenticated
  using (
    (author_id = auth.uid() and status in ('draft', 'rejected') and public.is_not_suspended())
    or public.is_moderator()
  );

-- Storage bucket for article cover images
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'post-covers',
  'post-covers',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "post_covers_public_read" on storage.objects;
create policy "post_covers_public_read"
  on storage.objects
  for select
  using (bucket_id = 'post-covers');

drop policy if exists "post_covers_auth_upload" on storage.objects;
create policy "post_covers_auth_upload"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'post-covers'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_not_suspended()
  );

drop policy if exists "post_covers_owner_delete" on storage.objects;
create policy "post_covers_owner_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'post-covers'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_moderator()
    )
  );
