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
import { inRegistrationPool } from "@/lib/auction/reg-pool";
import { logOwnerActivity } from "@/lib/owner-activity";
import { loadOwnersDirectory, loadRecommendations } from "@/lib/owners-directory";

export const metadata: Metadata = { title: "Owners’ portal" };
export const dynamic = "force-dynamic";

// The owners' portal, one page: Plan (squad strategies), Live pool (Season 2
// registrations as they're vetted) and the War Room for auction night — purse,
// category slots, squad gaps, the player on the block and who can still afford
// him. Everything after this first load is computed in the browser, and sales
// arrive over realtime — no reloads mid-auction.
export default async function WarRoomPage({ searchParams }: { searchParams: Promise<{ team?: string; tab?: string }> }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login?next=/owners");
  const { team: teamParam, tab } = await searchParams;
  void logOwnerActivity(profile, "visit", tab ?? "plan");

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
  const pooled = ((LEAGUE === "sdll" ? await inRegistrationPool(sb, all) : all) as typeof all).map((p) => ({ ...p, roleTags: roleTags({ link: p.cricheroes_link }) })) as WRPlayer[];
  // Unsold players carry no category until the SPI is published (tier.ts).
  const players = SPI_PUBLISHED ? pooled : pooled.map((p) => (p.team_id ? p : { ...p, auction_category: null }));
  // The planner uses the whole player database for now (Nikhil, 12 Nov 2026), one row per person:
  // the same player can sit in more than one import (SCCL + USCL), so keep one per CricHeroes
  // profile (else per name) — the sold row first, then the one with more matches.
  const chOf = (l: string | null) => l?.match(/player-profile\/(\d+)/)?.[1] ?? null;
  const byPerson = new Map<string, (typeof all)[number]>();
  for (const p of [...all].sort((a, b) => (b.team_id ? 1 : 0) - (a.team_id ? 1 : 0) || (b.bat_matches ?? 0) - (a.bat_matches ?? 0))) {
    const k = chOf(p.cricheroes_link) ?? `n:${p.full_name.toLowerCase().replace(/\s+/g, " ").trim()}`;
    if (!byPerson.has(k)) byPerson.set(k, p);
  }
  const planPlayers = [...byPerson.values()].map((p) => (SPI_PUBLISHED || p.team_id ? p : { ...p, auction_category: null })) as WRPlayer[];
  // Owners' Circle contacts: franchise owners and admins only, never the shared demo login (Demo XI).
  // Work in progress (Nikhil, 4 Dec 2026): admins only for now; owners get a coming-soon card and no contact data.
  // Opened to franchise owners on 10 Dec 2026 (Nikhil: "make recommendations public to owners in owners circle").
  const seesCircle = profile.role === "admin" || (profile.role === "owner" && !/^demo\b/i.test(mine.name));
  const circleTeams = seesCircle ? await loadOwnersDirectory() : null;
  const circleRecs = circleTeams ? await loadRecommendations(circleTeams.map((t) => t.team)) : {};
  const logos = Object.fromEntries(list.map((t) => [t.name, t.logo_url ?? null]));
  return (
    <OwnerPortal
      circle={{ teams: circleTeams, myTeam: mine.name, logos, recs: circleRecs }}
      spiSrc={`https://playfulventures.co.in/spi?owners=${spiPass()}`}
      tab={(["plan", "pool", "spi", "owners", "live"] as PortalTab[]).includes(tab as PortalTab) ? (tab as PortalTab) : "plan"}
      warRoom={{
        league: LEAGUE,
        leagueName: LEAGUE_NAME[LEAGUE],
        seasonId: seasonId ?? "",
        myTeamId: mine.id,
        canSwitch: profile.role === "admin",
        profileId: profile.id,
        canRecord: profile.role === "admin",
        teams: list.map(({ id, name, purse_total, purse_max, logo_url }) => ({ id, name, purse_total, purse_max, logo_url })),
        players,
        initialLot: { player_id: lot.status === "live" ? lot.player_id : null, current_bid: lot.current_bid, base_price: lot.base_price, leading_team_id: lot.leading_team_id },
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
