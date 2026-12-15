import { getCurrentProfile } from "@/lib/auth";
import { ownTeam } from "@/lib/auction/owner-team";
import { getAuctionSeasonId } from "@/lib/auction/target";
import { DEV_FIXTURE } from "@/lib/dev/fake-supabase";
import { ownFigure, publicView, readTender, saveFigure, teamMoney } from "@/lib/auction/sealed";
import { figureError } from "@/lib/auction/sealed-rules";

// An owner's sealed final figure (rule 12.3). The team comes from the login, never from the request, so nobody can
// send or read another team's figure. One figure per team: the store refuses a second.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const GRACE = 2000; // the network's share of the last second

async function who(req: Request): Promise<{ id: string; profile: string } | null> {
  const profile = await getCurrentProfile();
  // local design preview only: look through any team's eyes (?team=)
  if (DEV_FIXTURE) return { id: new URL(req.url).searchParams.get("team") ?? "", profile: "dev" };
  const team = await ownTeam(profile);
  return team && profile ? { id: team.id, profile: profile.id } : null;
}

export async function GET(req: Request) {
  const me = await who(req);
  const season = me && (await getAuctionSeasonId());
  if (!me || !season) return Response.json({ live: false, tender: null });
  try {
    const { live, tender } = await readTender(season);
    if (!tender || !tender.teams.some((t) => t.id === me.id)) return Response.json({ live, tender: null }, { headers: { "cache-control": "no-store" } });
    const [money, mine] = await Promise.all([teamMoney(me.id), tender.sent.has(me.id) ? ownFigure(tender, me.id) : null]);
    return Response.json({ live, tender: publicView(tender), me: me.id, left: money.left, size: money.size, mine: mine?.amount ?? null }, { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ error: "Couldn't read the tender." }, { status: 503 });
  }
}

export async function POST(req: Request) {
  const me = await who(req);
  if (!me) return Response.json({ error: "Sign in with your franchise login." }, { status: 403 });
  const season = await getAuctionSeasonId();
  const body = (await req.json().catch(() => null)) as { id?: string; amount?: number } | null;
  const amount = Number(body?.amount);
  try {
    const { tender } = season ? await readTender(season) : { tender: null };
    if (!tender || tender.id !== body?.id) return Response.json({ error: "This tender is closed." }, { status: 409 });
    if (!tender.teams.some((t) => t.id === me.id)) return Response.json({ error: "Your team isn't in this tender." }, { status: 403 });
    if (tender.sent.has(me.id)) return Response.json({ error: "Your team has already sent its figure." }, { status: 409 });
    if (tender.revealed || Date.now() > tender.endsAt + GRACE) return Response.json({ error: "Time is up. Tell the auctioneer." }, { status: 409 });
    const { left } = await teamMoney(me.id);
    const why = figureError(amount, tender.min, tender.max, left);
    if (why) return Response.json({ error: why }, { status: 400 });
    const r = await saveFigure(tender, me.id, { amount, by: me.profile, at: Date.now() });
    if (r === "exists") return Response.json({ error: "Your team has already sent its figure." }, { status: 409 });
    return Response.json({ ok: true, amount });
  } catch {
    return Response.json({ error: "It didn't go through. Try again, or tell the auctioneer." }, { status: 503 });
  }
}
