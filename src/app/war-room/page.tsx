import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuctionSeasonId, OWNER_DIVISIONS } from "@/lib/auction/target";
import { readLiveLot } from "@/lib/auction/read";
import { LEAGUE_NAME, LEAGUE } from "@/lib/league";
import { SPI_PUBLISHED } from "@/lib/scout/tier";
import { type WRPlayer, type WRTeam } from "./WarRoom";
import OwnerPortal, { type PortalTab } from "./OwnerPortal";
import { spiPass } from "@/lib/spi-pass";
import { selectAll } from "@/lib/supabase/select-all";
import { loadRoleTags } from "@/lib/auction/role-tags";
import { hallPhotos } from "@/lib/hall-photos";
import { inRegistrationPool, registrationMatcher } from "@/lib/auction/reg-pool";
import sll2Pool from "@/lib/auction/sll2-pool.json";
import { SLL2_RULES } from "@/lib/auction/rules";
import { logOwnerActivity } from "@/lib/owner-activity";
import { loadMySquad } from "@/lib/my-squad";
import { loadTeamKit, loadLeagueKit, kitPhones } from "@/lib/team-kit";
import { kitLink } from "@/lib/kit-link";
import { loadMatchCalendar } from "@/lib/match-calendar";
import { loadUnsold } from "@/lib/unsold";
import { finalResults } from "@/lib/auction/final-results";
import { loadOwnersDirectory, loadRecommendations } from "@/lib/owners-directory";

export const metadata: Metadata = { title: "Owners’ portal" };
export const dynamic = "force-dynamic";

// The owners' portal, one page: Plan (squad strategies), Live pool (Season 2
// registrations as they're vetted) and the War Room for auction night — purse,
// category slots, squad gaps, the player on the block and who can still afford
// him. Everything after this first load is computed in the browser, and sales
// arrive over realtime — no reloads mid-auction.
// The SLL-2 locked pool, as the hall runs it (src/lib/auction/sll2-pool.json, from hall/data/pool.json, 18 Dec 2026):
// registration id -> category, under-35 flag and whether he is still to be auctioned. The War Room's pool, suggestions
// and "if we lose him" list use only the 221 still to be auctioned; owners and retained players are with their teams.
// Categories come from here too: the imported scout_players categories are stale.
type Sll2 = {
  name: string; cat: string; u35: boolean; auction: boolean; role?: string | null; keeper?: boolean; team?: string; how?: string; hold?: boolean;
  spi?: { score: number; rank: number | null; bat: number | null; bowl: number | null; fld: number | null };
  stats?: { m: number | null; runs: number | null; avg: number | null; sr: number | null; wk: number | null; econ: number | null };
};
const SLL2 = (sll2Pool as { players: Record<string, Sll2> }).players;
const AUCTION_REGS = new Set(Object.entries(SLL2).filter(([, v]) => v.auction).map(([k]) => k));
// Players with a team before the auction (retained / owners, 60): on their teams, never in the pool. The hall is the
// record for who is where (18 Dec 2026): the database's own team links were Season 1 / test sales.
const TEAM_REGS = new Set(Object.entries(SLL2).filter(([, v]) => !v.auction && v.team && !v.hold).map(([k]) => k));
const SLL2_REGS = new Set([...AUCTION_REGS, ...TEAM_REGS]);
const teamKey = (n: string | null | undefined) => (n ?? "").toLowerCase().replace(/[^a-z]/g, "");

export default async function WarRoomPage({ searchParams }: { searchParams: Promise<{ team?: string; tab?: string }> }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login?next=/owners");
  const { team: teamParam, tab } = await searchParams;
  void logOwnerActivity(profile, "visit", tab ?? "squad");

  const seasonId = await getAuctionSeasonId();
  const sb = createAdminClient() as unknown as { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any

  const [{ data: teams }, { data: pool }, lot] = await Promise.all([
    sb.from("teams").select("id, name, division, purse_total, purse_max, owner_profile_id, logo_url").eq("season_id", seasonId).in("division", OWNER_DIVISIONS).order("name"),
    selectAll(sb, "scout_players", "id, source_id, cricheroes_link, full_name, photo_url, age, primary_role, batting_style, bowling_style, is_keeper, auction_category, bat_matches, runs, bat_avg, bat_sr, wickets, economy, bowl_sr, bat_index, bowl_index, overall_index, team_id, sold_price, acquired, rtm_against, is_rejected"),
    readLiveLot(seasonId),
  ]);

  const list = (teams ?? []) as (WRTeam & { owner_profile_id: string | null; division: string | null })[];
  // Owners see their own team; admins can look at any (?team=<name>),
  // defaulting to Gurugram Spartans.
  const mine =
    (profile.role === "owner" ? list.find((t) => t.owner_profile_id === profile.id) : null) ??
    list.find((t) => t.name === teamParam) ??
    list.find((t) => /spartans/i.test(t.name)) ??
    list[0];
  if (!mine) {
    return <main className="mx-auto max-w-[900px] px-4 py-16 text-muted">No teams in the active season yet.</main>;
  }

  // Only players in the Season 2 registration pool (src/lib/auction/reg-pool.ts),
  // plus anyone already sold. The USCL demo keeps its own imported pool.
  const all = ((pool ?? []) as (WRPlayer & { source_id: string | null; cricheroes_link: string | null })[]).filter((p) => !p.is_rejected);
  const roleTags = await loadRoleTags(sb);
  const regOf = new Map<string, string | null>();
  const matchReg = LEAGUE === "sdll" ? await registrationMatcher(sb) : null;
  // SLL-2: only rows tied to a registration in the hall's list; a database team link without one is ignored.
  const matched = matchReg
    ? (await inRegistrationPool(sb, all, SLL2_REGS, (p, reg) => regOf.set(p.id, reg), matchReg)).filter((p) => SLL2_REGS.has(regOf.get(p.id) ?? ""))
    : all;
  // One row per registration (the same player can sit in more than one import): the sold row first, then more matches.
  const seenReg = new Set<string>();
  const deduped = [...matched]
    .sort((a, b) => (b.team_id ? 1 : 0) - (a.team_id ? 1 : 0) || (b.bat_matches ?? 0) - (a.bat_matches ?? 0))
    .filter((p) => {
      const reg = regOf.get(p.id);
      if (!reg) return true;
      if (seenReg.has(reg)) return false;
      seenReg.add(reg);
      return true;
    });
  // Who is on which team comes from the hall, not the database: auction players start unsold (the hall's sales are
  // laid over them live, src/lib/hall-client.ts), retained players and owners sit with their hall team.
  const teamIdByKey = new Map(list.map((t) => [teamKey(t.name), t.id]));
  const hallTeam = (reg: string) => {
    const h = SLL2[reg];
    const id = h && !h.auction && h.team ? teamIdByKey.get(teamKey(h.team)) ?? null : null;
    // The hall puts owners and retained players in their squads at their category base price.
    const price = id ? SLL2_RULES.base[h.cat as keyof typeof SLL2_RULES.base] ?? null : null;
    return { team_id: id, sold_price: price, acquired: id ? h.how ?? "retained" : null, rtm_against: null };
  };
  const pooled = deduped.map((p) => {
    const reg = regOf.get(p.id) ?? "";
    const h = LEAGUE === "sdll" ? SLL2[reg] : undefined;
    return { ...p, reg_id: reg || null, ...(h ? { auction_category: h.cat, u35: h.u35, spi: h.spi ?? null, ...hallTeam(reg) } : {}), roleTags: roleTags({ link: p.cricheroes_link }) };
  }) as WRPlayer[];
  // Players in the hall's list with no stats row in the portal (25 on 18 Dec 2026): added from the hall's own record,
  // so the pool, the suggestions and "if we lose him" cover all 221.
  if (LEAGUE === "sdll") {
    const have = new Set(pooled.map((p) => p.reg_id));
    for (const reg of SLL2_REGS) {
      if (have.has(reg)) continue;
      const h = SLL2[reg], st = h.stats;
      pooled.push({
        id: `reg:${reg}`, full_name: h.name, photo_url: null, age: null, primary_role: h.role ?? null, batting_style: null, bowling_style: null,
        is_keeper: !!h.keeper, auction_category: h.cat, bat_matches: st?.m ?? null, runs: st?.runs ?? null, bat_avg: st?.avg ?? null, bat_sr: st?.sr ?? null,
        wickets: st?.wk ?? null, economy: st?.econ ?? null, bowl_sr: null, bat_index: null, bowl_index: null, overall_index: null, is_rejected: false,
        reg_id: reg, u35: h.u35, spi: h.spi ?? null, roleTags: [], ...hallTeam(reg),
      } as WRPlayer);
    }
  }
  // The big screen's photos (19 Dec 2026): owners see the same picture as the room, wherever the hall has one.
  if (LEAGUE === "sdll") {
    const pics = await hallPhotos(createAdminClient(), pooled.map((p) => p.reg_id));
    for (const p of pooled) { const u = p.reg_id ? pics.get(p.reg_id) : undefined; if (u) p.photo_url = u; }
  }
  // Unsold players outside the hall's list carry no category until the SPI is published (tier.ts).
  const players = SPI_PUBLISHED ? pooled : pooled.map((p) => (p.team_id || SLL2[p.reg_id ?? ""] ? p : { ...p, auction_category: null }));
  // The planner uses the whole player database for now (Nikhil, 12 Nov 2026), one row per person:
  // the same player can sit in more than one import (SCCL + USCL), so keep one per CricHeroes
  // profile (else per name) — the sold row first, then the one with more matches.
  const chOf = (l: string | null) => l?.match(/player-profile\/(\d+)/)?.[1] ?? null;
  const byPerson = new Map<string, (typeof all)[number]>();
  for (const p of [...all].sort((a, b) => (b.team_id ? 1 : 0) - (a.team_id ? 1 : 0) || (b.bat_matches ?? 0) - (a.bat_matches ?? 0))) {
    const k = chOf(p.cricheroes_link) ?? `n:${p.full_name.toLowerCase().replace(/\s+/g, " ").trim()}`;
    if (!byPerson.has(k)) byPerson.set(k, p);
  }
  // reg_id: so the hall's live sales land on the right row (src/lib/hall-client.ts), 18 Dec 2026.
  // SLL-2: teams from the hall here too (retained players and owners on their teams; no database test sales).
  const planPlayers = [...byPerson.values()].map((p) => {
    const reg = matchReg?.(p) ?? null;
    const teamFix = LEAGUE === "sdll" ? (reg && SLL2_REGS.has(reg) ? hallTeam(reg) : { team_id: null, sold_price: null, acquired: null, rtm_against: null }) : {};
    const q = { ...p, ...teamFix };
    return { ...(SPI_PUBLISHED || q.team_id ? q : { ...q, auction_category: null }), reg_id: reg };
  }) as WRPlayer[];
  // Owners and retained players with no row of their own in the player database (19 Dec 2026): taken from the War
  // Room's list, so the Plan tab counts them at their category base too and its purse left matches the hall's.
  if (LEAGUE === "sdll") {
    const inPlan = new Set(planPlayers.map((p) => p.reg_id).filter(Boolean));
    for (const p of pooled) if (p.reg_id && TEAM_REGS.has(p.reg_id) && p.team_id && !inPlan.has(p.reg_id)) { planPlayers.push(p); inPlan.add(p.reg_id); }
  }
  // Owners' Circle contacts: franchise owners and admins only, never the shared demo login (Demo XI).
  // Work in progress (Nikhil, 4 Dec 2026): admins only for now; owners get a coming-soon card and no contact data.
  // Opened to franchise owners on 10 Dec 2026 (Nikhil: "make recommendations public to owners in owners circle").
  const seesCircle = profile.role === "admin" || (profile.role === "owner" && !/^demo\b/i.test(mine.name));
  const circleTeams = seesCircle ? await loadOwnersDirectory() : null;
  const circleRecs = circleTeams ? await loadRecommendations(circleTeams.map((t) => t.team)) : {};
  const logos = Object.fromEntries(list.map((t) => [t.name, t.logo_url ?? null]));
  // My squad (20 Dec 2026): players' phones and emails, so only for the team's own login, or an admin.
  const ownSquad = LEAGUE === "sdll" && (profile.role === "admin" || (profile.role === "owner" && mine.owner_profile_id === profile.id));
  const squad = ownSquad ? await loadMySquad(mine.name) : null;
  // Team kit (21 Dec 2026): the team's own login or an admin edits its list; everyone sees each franchise's progress
  // and the league's size totals; the full list (all franchises, for the kit maker) only for an admin.
  const [ownKit, leagueKit] = LEAGUE === "sdll" && seesCircle ? await Promise.all([ownSquad ? loadTeamKit(mine.name) : null, loadLeagueKit(profile.role === "admin")]) : [null, null];
  // Admin only (Nikhil, 21 Dec 2026): a WhatsApp button per player that opens Nikhil's own WhatsApp with a ready
  // message and the player's kit link. The phone numbers reach only the admin's browser.
  let wa: Record<string, string> | null = null;
  if (profile.role === "admin" && ownKit) {
    const phones = await kitPhones(ownKit.players.map((p) => p.reg));
    wa = {};
    for (const p of ownKit.players) {
      if (!phones[p.reg]) continue;
      const first = p.player.split(" ")[0];
      const text = `Hi ${first}, Nikhil here from SLL. Please check your Season 2 kit for ${ownKit.team}: the name on your jersey, your number and your sizes. If all is right, just tap OK on this page: ${kitLink(p.reg)}`;
      wa[p.reg] = `https://wa.me/91${phones[p.reg]}?text=${encodeURIComponent(text)}`;
    }
  }
  const kit = leagueKit
    ? { team: mine.name, logo: mine.logo_url ?? null, players: ownKit?.players ?? null, submittedAt: ownKit?.submittedAt ?? null, canEdit: !!ownKit, league: leagueKit, wa }
    : null;
  return (
    <OwnerPortal
      squad={{ squad, logo: mine.logo_url ?? null, teamName: mine.name }}
      kit={kit}
      unsold={LEAGUE === "sdll" ? await loadUnsold() : null}
      changes={LEAGUE === "sdll" ? await finalResults().then((r) => (r?.changes ?? []).map((c) => ({ ...c, teams: c.teams.map((id) => r!.teams.find((t) => t.id === id)?.name ?? id) }))) : []}
      calendar={LEAGUE === "sdll" ? { cal: await loadMatchCalendar(profile.role === "admin"), myTeamId: mine.id, myTeam: mine.name, logo: mine.logo_url ?? null, isAdmin: profile.role === "admin" } : null}
      circle={{ teams: circleTeams, myTeam: mine.name, logos, recs: circleRecs }}
      spiSrc={`https://playfulventures.co.in/spi?owners=${spiPass()}`}
      tab={(["squad", "kit", "calendar", "unsold", "plan", "pool", "spi", "owners", "live", "rivals"] as PortalTab[]).includes(tab as PortalTab) ? (tab as PortalTab) : "squad"}
      warRoom={{
        league: LEAGUE,
        leagueName: LEAGUE_NAME[LEAGUE],
        seasonId: seasonId ?? "",
        myTeamId: mine.id,
        canSwitch: profile.role === "admin",
        profileId: profile.id,
        canRecord: profile.role === "admin",
        teams: list.map(({ id, name, purse_total, purse_max, logo_url, division }) => ({ id, name, purse_total, purse_max, logo_url, division })),
        players,
        // SLL-2: the player on the block comes from the hall (first poll, a few seconds); the database lot is a test leftover.
        initialLot: LEAGUE === "sdll"
          ? { player_id: null, current_bid: null, base_price: null, leading_team_id: null }
          : { player_id: lot.status === "live" ? lot.player_id : null, current_bid: lot.current_bid, base_price: lot.base_price, leading_team_id: lot.leading_team_id },
      }}
      plan={{
        seasonId: seasonId ?? "",
        profileId: profile.id,
        team: { id: mine.id, name: mine.name, purse_total: mine.purse_total, purse_max: mine.purse_max ?? null, logo_url: mine.logo_url ?? null },
        leagueName: LEAGUE_NAME[LEAGUE],
        players: planPlayers,
      }}
    />
  );
}
