-- Owners' secret-bid figures on their way to the auction hall (19 Dec 2026). An owner sends a figure from the portal
-- (/api/hall/tender, any network); the hall collects it from /api/hall/queue about once a second and writes back what
-- it did with it (done, or error + the reason). Written and read only by the app's server routes (service role):
-- no RLS policies = nobody reads or writes it with the anon key. Paste once into the Supabase SQL Editor.
create table if not exists public.hall_tender_queue (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  hall_team text not null,
  portal_team uuid,
  profile_id uuid,
  type text not null,
  amount integer not null,
  anyway boolean not null default false,
  sent_at bigint not null,
  status text not null default 'pending',
  message text,
  done_at timestamptz
);
create index if not exists hall_tender_queue_pending on public.hall_tender_queue (status, id);
create index if not exists hall_tender_queue_team on public.hall_tender_queue (hall_team, id desc);
alter table public.hall_tender_queue enable row level security;
