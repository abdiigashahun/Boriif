-- 0006_reports.sql
-- Post and comment reporting table with RLS policies.

do $$
begin
  if not exists (select 1 from pg_type where typname = 'report_target_type') then
    create type public.report_target_type as enum ('post', 'comment');
  end if;
  if not exists (select 1 from pg_type where typname = 'report_reason') then
    create type public.report_reason as enum (
      'spam',
      'harassment',
      'misinformation',
      'hate_speech',
      'other'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'report_status') then
    create type public.report_status as enum ('open', 'resolved', 'dismissed');
  end if;
end
$$;

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type public.report_target_type not null,
  post_id uuid references public.posts (id) on delete cascade,
  comment_id uuid references public.comments (id) on delete cascade,
  reason public.report_reason not null,
  details text not null default '',
  status public.report_status not null default 'open',
  reviewed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reports_target_check check (
    (target_type = 'post' and post_id is not null and comment_id is null)
    or (target_type = 'comment' and comment_id is not null and post_id is null)
  ),
  constraint reports_details_len check (char_length(details) <= 500)
);

create index if not exists reports_status_created_idx
  on public.reports (status, created_at desc);

create unique index if not exists reports_unique_open_post_idx
  on public.reports (reporter_id, post_id)
  where target_type = 'post' and status = 'open';

create unique index if not exists reports_unique_open_comment_idx
  on public.reports (reporter_id, comment_id)
  where target_type = 'comment' and status = 'open';

drop trigger if exists reports_set_updated_at on public.reports;
create trigger reports_set_updated_at
  before update on public.reports
  for each row
  execute function public.set_updated_at();

alter table public.reports enable row level security;

drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_insert_own"
  on public.reports
  for insert
  to authenticated
  with check (reporter_id = auth.uid() and public.is_not_suspended());

drop policy if exists "reports_select_own_or_moderator" on public.reports;
create policy "reports_select_own_or_moderator"
  on public.reports
  for select
  to authenticated
  using (reporter_id = auth.uid() or public.is_moderator());

drop policy if exists "reports_update_moderator" on public.reports;
create policy "reports_update_moderator"
  on public.reports
  for update
  to authenticated
  using (public.is_moderator())
  with check (public.is_moderator());
