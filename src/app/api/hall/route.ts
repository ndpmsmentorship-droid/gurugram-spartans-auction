import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuctionSeasonId, OWNER_DIVISIONS } from "@/lib/auction/target";
import { readHall, nameKey, type HallState } from "@/lib/hall";
import { LEAGUE } from "@/lib/league";
import { ownersSeeHall } from "@/lib/hall-visibility";
import { finalResults } from "@/lib/auction/final-results";
import sll2Pool from "@/lib/auction/sll2-pool.json";

// Hall player id -> registration id (18 Dec 2026): sales are matched to the portal's lists by registration, not by
// name — 37 hall names (the exact registration names) differ from the imported scout_players names.
const REG_OF_HALL = new Map(Object.entries((sll2Pool as { players: Record<string, { hid: string }> }).players).map(([reg, v]) => [v.hid, reg]));

// The owners' portal asks here every few seconds (src/lib/hall-client.ts). Answers, for the signed-in owner:
//   tender: his franchise's secret-bid link on the hall, and whether a tender is open for him right now
//   sold:   every player the hall has sold, as { key (name), team_id (portal team), sold_price }
// The portal lays "sold" over its own squads, so a player bought in the hall shows as bought here.
// Read-only: nothing is written anywhere. hall: null when the hall is not running.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type TeamRow = { id: string; name: string; owner_profile_id: string | null };
let teamsCache: { at: number; season: string | null; rows: TeamRow[] } | null = null;

export async function GET(req: Request) {
  const profile = await getCurrentProfile();
  if (!profile) return Response.json({ hall: null }, { status: 401 });
  // Dry run (19 Dec 2026): owners see nothing from the hall until the league opens it to them; admins always do.
  // The auction is over (20 Dec 2026): the saved record of the night answers, not the hall (its laptop is off).
  const final = LEAGUE === "sdll" ? await finalResults() : null;
  if (!final && profile.role !== "admin" && !(await ownersSeeHall(createAdminClient()))) return Response.json({ hall: null, hidden: true });
  const hall: HallState | null = final
    ? { season: "live", via: "internet", lot: null, sales: final.sales, teams: final.teams.map((t) => ({ ...t, tender: null, local: "" })) }
    : await readHall();
  if (!hall) return Response.json({ hall: null });

  // The portal's franchises (cached a minute: they don't change on auction night).
  if (!teamsCache || Date.now() - teamsCache.at > 60_000) {
    const seasonId = await getAuctionSeasonId();
    const sb = createAdminClient() as unknown as { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any
    const { data } = await sb.from("teams").select("id, name, owner_profile_id").eq("season_id", seasonId).in("division", OWNER_DIVISIONS);
    teamsCache = { at: Date.now(), season: seasonId, rows: (data ?? []) as TeamRow[] };
  }
  const portalTeamByKey = new Map(teamsCache.rows.map((t) => [nameKey(t.name), t]));
  const portalTeamOf = (hallTeamName: string | null) => portalTeamByKey.get(nameKey(hallTeamName)) ?? null;

  // Whose portal this is: an owner sees his own franchise; an admin the one he is looking at (?team=<name>).
  const asked = new URL(req.url).searchParams.get("team");
  const mine =
    (profile.role === "owner" ? teamsCache.rows.find((t) => t.owner_profile_id === profile.id) : null) ??
    (profile.role === "admin" && asked ? teamsCache.rows.find((t) => t.name === asked) : null) ??
    null;
  const myHall = mine ? hall.teams.find((t) => nameKey(t.name) === nameKey(mine.name)) ?? null : null;

  const sold = hall.sales
    .map((s) => ({ key: nameKey(s.name), reg: REG_OF_HALL.get(s.pid) ?? null, name: s.name, team_id: portalTeamOf(s.teamName)?.id ?? null, team: portalTeamOf(s.teamName)?.name ?? s.teamName, sold_price: s.price, at: s.at ?? null }))
    .filter((s) => s.key && s.team_id);

  // A sample player (demo lot, 19 Dec 2026): not in the pool, so the War Zone shows him from the hall's own name and
  // photo (owners-private/hall-photos/<pid>.jpg). His sale never reaches the portal: the hall leaves demo sales out.
  const demo = !!hall.lot && /^sample\d+$/.test(hall.lot.pid);
  // Never lets a photo problem break the feed: no photo, initials instead.
  const demoPhoto = demo
    ? await Promise.resolve()
        .then(() => createAdminClient().storage.from("owners-private").createSignedUrl(`hall-photos/${hall.lot!.pid}.jpg`, 6 * 60 * 60))
        .then((r) => r?.data?.signedUrl ?? null)
        .catch(() => null)
    : null;
  return Response.json({
    hall: {
      via: hall.via,
      final: !!final,
      tender: myHall && !final
        ? { team: myHall.name, url: myHall.tender ?? myHall.local, open: !!hall.lot?.tender && hall.lot.tenderTeams.includes(myHall.id), player: hall.lot?.tender ? hall.lot.name : null }
        : null,
      sold,
      // The player on the block (SLL-2 War Zone): exactly the player the big screen shows, in every phase, with the
      // result once the hammer falls, until the next player is put up (19 Dec 2026).
      lot: hall.lot
        ? {
            phase: hall.lot.phase,
            result: (() => {
              if (hall.lot!.phase !== "sold") return null;
              const s = [...hall.sales].reverse().find((x) => x.pid === hall.lot!.pid);
              const t = s ? portalTeamOf(s.teamName) : null;
              return s ? { team_id: t?.id ?? null, team: t?.name ?? s.teamName ?? null, price: s.price } : null;
            })(),
            reg: REG_OF_HALL.get(hall.lot.pid) ?? null,
            name: hall.lot.name,
            bid: hall.lot.bid ?? null,
            leader_team_id: hall.lot.leader ? portalTeamOf(hall.teams.find((t) => t.id === hall.lot!.leader)?.name ?? null)?.id ?? null : null,
            tender: hall.lot.tender,
            ...(demo && { demo: true, photo: demoPhoto, cat: hall.lot.cat ?? null }),
          }
        : null,
      // Every franchise as the hall counts it: retained players and owners included, top-up included in the purse.
      // Goa Monks' 18th place (Wasim Ahmed) is on hold with the League (20 Dec 2026), so it counts 17, as in the hall.
      teams: hall.teams
        .map((t) => ({ team_id: portalTeamOf(t.name)?.id ?? null, count: t.count, spent: t.spent, purse: t.purse ?? null, A: t.A ?? 0, B: t.B ?? 0, L: t.L ?? 0, u35: t.u35 ?? 0 }))
        .filter((t) => t.team_id),
    },
  });
}
