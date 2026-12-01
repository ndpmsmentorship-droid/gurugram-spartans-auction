-- Owners' portal activity log (Nikhil, 1 Dec 2026: "track owners activity on the portal").
-- Additive: one new table, nothing else changes. Paste once into the Supabase SQL Editor (project hlouwxtyotrmlehaxgav).
-- Written only by the app's server routes (service role); read only by /admin/owner-activity. No RLS policies =
-- nobody reads or writes it with the anon key.
create table if not exists public.owner_activity (
  id bigserial primary key,
  at timestamptz not null default now(),
  profile_id uuid not null,
  team_id uuid,
  team_name text,
  kind text not null,      -- visit · tab · heartbeat · download · recommend · withdraw · xii_save · library · ai_chat · login
  detail text
);
create index if not exists owner_activity_at on public.owner_activity (at desc);
create index if not exists owner_activity_profile_at on public.owner_activity (profile_id, at desc);
alter table public.owner_activity enable row level security;
