-- Run this once in your Supabase SQL Editor (https://supabase.com)
-- 100% Free Tier compatible. Enables 2-player persistent rooms & autosaving.

create table if not exists public.sherlock_rooms (
  room_code text primary key,
  host_name text not null,
  guest_name text,
  story_state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.sherlock_rooms enable row level security;

-- Allow players with the room code to read, create, and update their investigation
create policy "Allow public read sherlock_rooms"
  on public.sherlock_rooms for select
  using (true);

create policy "Allow public insert sherlock_rooms"
  on public.sherlock_rooms for insert
  with check (true);

create policy "Allow public update sherlock_rooms"
  on public.sherlock_rooms for update
  using (true);

-- Enable Realtime on this table
alter publication supabase_realtime add table public.sherlock_rooms;
