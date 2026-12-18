-- The auction hall's live state, pushed by the hall (18 Dec 2026). The hall runs offline on the organiser's laptop and
-- sends its state here on every change (player on the block, bids, sales, team totals), so the owners' War Zone follows
-- it without the portal ever reaching back into the hall: no tunnel address, nothing to update when the hall restarts.
-- Additive: two new tables, nothing else changes. Paste once into the Supabase SQL Editor (project hlouwxtyotrmlehaxgav).

-- The state itself: written only by /api/hall/push (service role, after checking HALL_PUSH_SECRET) and read only by
-- /api/hall on the server. No RLS policies = nobody reads or writes it with the anon key (it holds every team's
-- secret-bid link; sealed figures are never sent by the hall).
create table if not exists public.hall_live (
  id int primary key default 1 check (id = 1),
  state jsonb not null,
  seq bigint not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.hall_live enable row level security;

-- A bare change counter, so signed-in browsers hear "the hall changed" over realtime and fetch /api/hall at once.
-- Holds nothing but a number and a time.
create table if not exists public.hall_live_tick (
  id int primary key default 1 check (id = 1),
  seq bigint not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.hall_live_tick enable row level security;
drop policy if exists hall_live_tick_read on public.hall_live_tick;
create policy hall_live_tick_read on public.hall_live_tick for select to authenticated using (true);
alter publication supabase_realtime add table public.hall_live_tick;
