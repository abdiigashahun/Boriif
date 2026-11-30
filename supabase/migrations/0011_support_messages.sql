-- 0011_support_messages.sql
-- Support inbox table for human support tickets shown in /admin.

do $$
begin
  if not exists (select 1 from pg_type where typname = 'support_status') then
    create type public.support_status as enum ('open', 'resolved');
  end if;
end
$$;

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  sender_name text not null,
  sender_email text not null,
  subject text not null,
  message text not null,
  status public.support_status not null default 'open',
  reviewed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint support_sender_name_len check (char_length(trim(sender_name)) between 2 and 80),
  constraint support_sender_email_len check (char_length(trim(sender_email)) between 5 and 254),
  constraint support_subject_len check (char_length(trim(subject)) between 3 and 140),
  constraint support_message_len check (char_length(trim(message)) between 5 and 2000)
);

create index if not exists support_messages_status_created_idx
  on public.support_messages (status, created_at desc);

drop trigger if exists support_messages_set_updated_at on public.support_messages;
create trigger support_messages_set_updated_at
  before update on public.support_messages
  for each row
  execute function public.set_updated_at();

alter table public.support_messages enable row level security;

drop policy if exists "support_messages_select_moderator" on public.support_messages;
create policy "support_messages_select_moderator"
  on public.support_messages
  for select
  to authenticated
  using (public.is_moderator());

drop policy if exists "support_messages_update_moderator" on public.support_messages;
create policy "support_messages_update_moderator"
  on public.support_messages
  for update
  to authenticated
  using (public.is_moderator())
  with check (public.is_moderator());

drop policy if exists "support_messages_delete_moderator" on public.support_messages;
create policy "support_messages_delete_moderator"
  on public.support_messages
  for delete
  to authenticated
  using (public.is_moderator());
