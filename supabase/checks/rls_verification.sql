-- Documented RLS & Trigger Verification Checks for Boriif
-- Run inside a transaction that rolls back (BEGIN; ... ROLLBACK;) in Supabase SQL Editor
-- after creating sample test users (e.g. via `npm run db:seed`).

-- 1. Verify RLS is enabled on all public tables
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('profiles', 'categories', 'posts', 'post_likes', 'comments', 'reports', 'rate_limit_events');
-- Expected: rowsecurity = true on every row.

-- 2. Verify a reader cannot escalate their own role or unsuspended status
-- Simulate authenticated JWT for a reader:
-- select set_config('request.jwt.claim.sub', '<reader_uuid>', true);
-- select set_config('request.jwt.claim.role', 'authenticated', true);
-- update public.profiles set role = 'admin' where id = '<reader_uuid>';
-- Expected: ERROR: Only admins can change role or suspension status

-- 3. Verify a new writer (< 3 approved posts) cannot directly publish a post
-- update public.posts set status = 'published' where author_id = '<new_writer_uuid>';
-- Expected: ERROR: Writers must have at least 3 approved posts to publish directly

-- 4. Verify comments cannot nest deeper than one level
-- insert into public.comments (post_id, author_id, parent_id, body)
-- values ('<post_id>', '<user_id>', '<reply_comment_id_with_non_null_parent>', 'Nested too deep');
-- Expected: ERROR: Replies are limited to one level

-- 5. Verify anonymous users can only read published, non-hidden posts
-- select set_config('request.jwt.claim.role', 'anon', true);
-- select count(*) from public.posts where status <> 'published' or is_hidden = true;
-- Expected: 0
