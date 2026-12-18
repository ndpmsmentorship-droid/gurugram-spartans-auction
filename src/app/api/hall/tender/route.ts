import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuctionSeasonId, OWNER_DIVISIONS } from "@/lib/auction/target";
import { hallSeason, nameKey, type HallState } from "@/lib/hall";

// The owner's secret bid, through the portal (19 Dec 2026). Works from any network: the owner's phone never talks to
// the hall. The hall pushes each team's own view (hall_live.state.views, never another team's figure or safe limit);
// a figure sent here waits in hall_tender_queue until the hall collects it (/api/hall/queue, about once a second),
// and the hall's answer (taken, or why not) comes back the same way. Owners only, and only for their own team.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Db = { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any
type View = { team: { id: string }; tender: { inTender: boolean; open: boolean; closed: boolean } | null; lot: { photo?: string | null } | null; now: number };
type Pushed = HallState & { views?: Record<string, View>; pushedAt?: number };

const FRESH_MS = 90_000;
let teamsCache: { at: number; rows: { id: string; name: string; owner_profile_id: string | null }[] } | null = null;

async function context() {
  const profile = await getCurrentProfile();
  if (!profile) return { error: Response.json({ error: "Sign in first" }, { status: 401 }) };
  if (profile.role !== "owner") return { error: Response.json({ owner: false, state: null, title: "Owners only", text: "Secret bids are sent from an owner's login." }) };
  const sb = createAdminClient() as unknown as Db;
  if (!teamsCache || Date.now() - teamsCache.at > 60_000) {
    const seasonId = await getAuctionSeasonId();
    const { data } = await sb.from("teams").select("id, name, owner_profile_id").eq("season_id", seasonId).in("division", OWNER_DIVISIONS);
    teamsCache = { at: Date.now(), rows: data ?? [] };
  }
  const mine = teamsCache.rows.find((t) => t.owner_profile_id === profile.id) ?? null;
  if (!mine) return { error: Response.json({ state: null, title: "No team", text: "This login is not linked to a franchise." }) };
  const { data: row } = await sb.from("hall_live").select("state, updated_at").eq("id", 1).maybeSingle();
  const r = row as { state: Pushed; updated_at: string } | null;
  const live = r && r.state?.season === hallSeason() && Date.now() - Date.parse(r.updated_at) < FRESH_MS ? r : null;
  const hallTeam = live?.state.teams.find((t) => nameKey(t.name) === nameKey(mine.name)) ?? null;
  return { sb, profile, mine, live, hallTeam };
}

export async function GET() {
  const c = await context();
  if ("error" in c) return c.error;
  const { sb, live, hallTeam } = c;
  if (!live || !hallTeam) return Response.json({ state: null, title: "The auction hall is offline", text: "This page wakes up by itself once the hall is running." });
  const view = live.state.views?.[hallTeam.id];
  if (!view?.tender?.inTender) return Response.json({ state: null });
  // The hall's clock now: its time at the push plus how long the push has been sitting here.
  const now = (live.state.pushedAt ?? Date.parse(live.updated_at)) + (Date.now() - Date.parse(live.updated_at));
  const state = { ...view, now, lot: view.lot ? { ...view.lot, photo: null } : null };
  // The hall's answer to this team's last figure, if it refused it in the last minute.
  const { data: q } = await sb.from("hall_tender_queue").select("id, status, message, created_at").eq("hall_team", hallTeam.id)
    .order("id", { ascending: false }).limit(1);
  const last = (q ?? [])[0] as { id: number; status: string; message: string | null; created_at: string } | undefined;
  const error = last && last.status === "error" && Date.now() - Date.parse(last.created_at) < 60_000 ? { id: last.id, message: last.message ?? "Not accepted" } : null;
  return Response.json({ state, error }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const c = await context();
  if ("error" in c) return c.error;
  const { sb, profile, mine, live, hallTeam } = c;
  const body = await req.json().catch(() => null) as { type?: string; amount?: number; anyway?: boolean } | null;
  const type = body?.type;
  const amount = Number(body?.amount);
  if (type !== "tender_submit" && type !== "tender_warning_declined") return Response.json({ error: "Not allowed" }, { status: 400 });
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 10_000_000) return Response.json({ error: "Enter a whole figure" }, { status: 400 });
  if (!live || !hallTeam) return Response.json({ error: "The auction hall is offline: hand your figure to the desk" }, { status: 409 });
  const view = live.state.views?.[hallTeam.id];
  if (!view?.tender?.inTender || !view.tender.open) return Response.json({ error: "No secret bid is open for your team" }, { status: 409 });
  const { error } = await sb.from("hall_tender_queue").insert({
    hall_team: hallTeam.id, portal_team: mine.id, profile_id: profile.id, type, amount, anyway: !!body?.anyway, sent_at: Date.now(),
  });
  if (error) return Response.json({ error: "Could not send, try again" }, { status: 500 });
  return Response.json({ ok: true });
}
