import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { ownersSeeHall } from "@/lib/hall-visibility";
import { getAuctionSeasonId, OWNER_DIVISIONS } from "@/lib/auction/target";
import { hallSeason, nameKey, type HallState } from "@/lib/hall";
import { hallSignal, realtimeConfig } from "@/lib/hall-signal";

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
// While sealed bids run the hall reports every 5 s; quiet for longer than this and a figure is not taken (it could not
// reach the hall in time), so the owner is told at once to use the paper slip.
const SEND_FRESH_MS = 15_000;
// The big screen's own photo of the player on the block (owners-private/hall-photos/<hall id>.jpg, uploaded by the
// hall), as a signed link kept for an hour (19 Dec 2026). None found: the page shows his initials.
const photoCache = new Map<string, { at: number; url: string | null }>();
async function hallPhoto(sb: Db, pid: string | null | undefined): Promise<string | null> {
  if (!pid || !/^[a-z0-9]{6,32}$/i.test(pid)) return null;
  const hit = photoCache.get(pid);
  if (hit && Date.now() - hit.at < 60 * 60_000) return hit.url;
  let url: string | null = null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (sb as any).storage.from("owners-private").createSignedUrl(`hall-photos/${pid}.jpg`, 3 * 60 * 60);
    url = data?.signedUrl ?? null;
  } catch { url = null; }
  photoCache.set(pid, { at: Date.now(), url });
  return url;
}

let teamsCache: { at: number; rows: { id: string; name: string; owner_profile_id: string | null }[] } | null = null;

async function loadTeams(sb: Db) {
  if (!teamsCache || Date.now() - teamsCache.at > 60_000) {
    const seasonId = await getAuctionSeasonId();
    const { data } = await sb.from("teams").select("id, name, owner_profile_id").eq("season_id", seasonId).in("division", OWNER_DIVISIONS);
    teamsCache = { at: Date.now(), rows: data ?? [] };
  }
  return teamsCache.rows;
}

// Who sends the figure, and for which team. An owner: always their own team. An admin (19 Dec 2026, Nikhil): the team
// they are looking at in the War Zone (?team=<team id>), so the organiser can run and test the secret bid without an
// owner's login. The hall marks every figure an admin enters as entered by the admin.
async function context(req: Request) {
  const teamParam = new URL(req.url).searchParams.get("team");
  const sb = createAdminClient() as unknown as Db;
  // The sign-in check, the team list and the hall's latest state are read side by side (19 Dec 2026): one wait, not three.
  const [profile, teams, hall] = await Promise.all([
    getCurrentProfile(),
    loadTeams(sb),
    sb.from("hall_live").select("state, updated_at").eq("id", 1).maybeSingle(),
  ]);
  if (!profile) return { error: Response.json({ error: "You were signed out, so your figure was NOT sent. Sign in again.", signedOut: true }, { status: 401 }) };
  const admin = profile.role === "admin";
  // Dry run (19 Dec 2026): no secret bid for owners until the league opens the hall to them; admins can still test.
  if (!admin && !(await ownersSeeHall(sb))) return { error: Response.json({ state: null, title: "Not open yet", text: "The auction opens here when the league starts it." }) };
  if (!admin && profile.role !== "owner") return { error: Response.json({ owner: false, state: null, title: "Owners only", text: "Secret bids are sent from an owner's login." }) };
  const mine = admin ? teams.find((t) => t.id === teamParam) ?? null : teams.find((t) => t.owner_profile_id === profile.id) ?? null;
  if (!mine) {
    return { error: Response.json(admin
      ? { admin, state: null, title: "Pick a team", text: "Open the secret bid from the War Zone with the team selected." }
      : { state: null, title: "No team", text: "This login is not linked to a franchise." }) };
  }
  const r = (hall as { data: unknown }).data as { state: Pushed; updated_at: string } | null;
  const live = r && r.state?.season === hallSeason() && Date.now() - Date.parse(r.updated_at) < FRESH_MS ? r : null;
  const hallTeam = live?.state.teams.find((t) => nameKey(t.name) === nameKey(mine.name)) ?? null;
  return { sb, profile, mine, live, hallTeam, admin };
}

export async function GET(req: Request) {
  const c = await context(req);
  if ("error" in c) return c.error;
  const { sb, live, hallTeam, admin } = c;
  const rt = realtimeConfig(); // the page listens for the hall's "changed" signal with this (public) address and key
  if (!live || !hallTeam) return Response.json({ state: null, rt, admin, title: "The auction hall is offline", text: "This page wakes up by itself once the hall is running." });
  const view = live.state.views?.[hallTeam.id];
  if (!view?.tender?.inTender) return Response.json({ state: null, rt, admin });
  // The hall's clock now: its time at the push plus how long the push has been sitting here.
  const now = (live.state.pushedAt ?? Date.parse(live.updated_at)) + (Date.now() - Date.parse(live.updated_at));
  const lotPid = (live.state as { lot?: { pid?: string } | null }).lot?.pid ?? null;
  const state = { ...view, now, lot: view.lot ? { ...view.lot, photo: await hallPhoto(sb, lotPid) } : null };
  // The hall's answer to this team's last figure, if it refused it in the last minute.
  const { data: q } = await sb.from("hall_tender_queue").select("id, status, message, created_at").eq("hall_team", hallTeam.id)
    .order("id", { ascending: false }).limit(1);
  const last = (q ?? [])[0] as { id: number; status: string; message: string | null; created_at: string } | undefined;
  const error = last && last.status === "error" && Date.now() - Date.parse(last.created_at) < 60_000 ? { id: last.id, message: last.message ?? "Not accepted" } : null;
  const hallAge = Date.now() - Date.parse(live.updated_at); // how long since the hall last reported
  return Response.json({ state, error, rt, hallAge, admin, now: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const c = await context(req);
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
  if (Date.now() - Date.parse(live.updated_at) > SEND_FRESH_MS) {
    return Response.json({ error: "The auction hall has lost its connection, so your figure can't reach it. Hand it to the desk on a paper slip.", hallOffline: true }, { status: 409 });
  }
  // Already sealed (a second device on the same login, or a retry after the first one got through).
  const mineNow = (view.tender as { mine?: number | null }).mine;
  if (type === "tender_submit" && mineNow != null) {
    if (mineNow === amount) return Response.json({ ok: true, already: true });
    return Response.json({ error: `Your team's figure is already sealed at $${mineNow.toLocaleString("en-IN")}. It can't be changed.` }, { status: 409 });
  }
  const { error } = await sb.from("hall_tender_queue").insert({
    hall_team: hallTeam.id, portal_team: mine.id, profile_id: profile.id, type, amount, anyway: !!body?.anyway, sent_at: Date.now(),
  });
  if (error) return Response.json({ error: "Could not send, try again" }, { status: 500 });
  await hallSignal("hall-queue", "bid", { at: Date.now() }); // the hall collects it now, not at its next check
  return Response.json({ ok: true });
}
