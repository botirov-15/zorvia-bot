-- ZORVIA MUSIC database schema
-- Run this once in Supabase SQL Editor.

create table if not exists public.favorites (
  id bigint generated always as identity primary key,
  telegram_user_id text not null,
  track_id text not null,
  track jsonb not null,
  created_at timestamptz not null default now(),
  constraint favorites_user_track_unique unique (telegram_user_id, track_id)
);

create table if not exists public.search_history (
  id bigint generated always as identity primary key,
  telegram_user_id text not null,
  query text not null check (char_length(query) between 1 and 100),
  created_at timestamptz not null default now()
);

create index if not exists favorites_user_created_idx
  on public.favorites (telegram_user_id, created_at desc);

create index if not exists history_user_created_idx
  on public.search_history (telegram_user_id, created_at desc);

alter table public.favorites enable row level security;
alter table public.search_history enable row level security;

-- No anon/authenticated policies are created.
-- All database access goes through the trusted Node.js backend,
-- which verifies Telegram Web App initData and uses the server-only service role key.
revoke all on table public.favorites from anon, authenticated;
revoke all on table public.search_history from anon, authenticated;

grant all on table public.favorites to service_role;
grant all on table public.search_history to service_role;
grant usage, select on all sequences in schema public to service_role;
