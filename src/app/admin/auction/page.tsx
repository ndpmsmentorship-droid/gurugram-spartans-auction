import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { readLiveLot } from "@/lib/auction/read";
import { getAuctionSeasonId, AUCTION_DIVISIONS, onAuctionBoard } from "@/lib/auction/target";
import { rankPlayers } from "@/lib/scout/ranks";
import { normCategory } from "@/lib/scout/tier";
import type { ScoutPlayerRow } from "@/lib/supabase/types";
import AuctionConsole, { type ConsolePlayer, type ConsoleTeam } from "./AuctionConsole";
import LotControl, { type LotPlayer, type LotTeam, type LotView } from "./LotControl";
import { selectAll } from "@/lib/supabase/select-all";

export const dynamic = "force-dynamic";

export default async function AdminAuctionPage() {
  // The auction runs on the SCCL Elite/Fighters teams (owners' teams).
  const seasonId = await getAuctionSeasonId();
  if (!seasonId) {
    return <p className="text-muted">Auction season not found.</p>;
  }

  // /admin is gated to admins (admin/layout). Use the service-role client so the
  // console isn't blocked by RLS. scout_players' new columns aren't typed yet.
  const supabase = createAdminClient();
  const sb = supabase as unknown as { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any

  const [{ data: teams }, { data: players }, { data: ranking }, { data: lastSell }] = await Promise.all([
    sb
      .from("teams")
      .select("id, name, division, purse_total, purse_max")
      .eq("season_id", seasonId)
      .in("division", AUCTION_DIVISIONS)
      .order("name"),
    selectAll(
      sb,
      "scout_players",
      "id, full_name, auction_category, primary_role, is_keeper, age, team_id, sold_price, acquired, rtm_against, is_marquee, " +
        "photo_url, bat_matches, runs, bat_avg, bat_sr, wickets, economy, bat_index, bowl_index, overall_index"
    ).then((r) => ({ ...r, data: r.data?.sort((a, b) => String(a.full_name).localeCompare(String(b.full_name))) ?? null })),
    // full rows, so the lot control can show each player's overall rank —
    // the auctioneer needs to know if the next lot is a #3 or a #300
    selectAll(sb, "scout_players"),
    // the RTM panel preselects the latest sale
    sb.from("auction_event").select("player_id").eq("season_id", seasonId).eq("kind", "sell").order("id", { ascending: false }).limit(1).maybeSingle(),
  ]);

  const rows = (players ?? []) as (ConsolePlayer & { is_marquee: boolean })[];

  const rankMap = new Map<string, number>();
  for (const p of rankPlayers((ranking ?? []) as ScoutPlayerRow[])) {
    rankMap.set(p.id, p.overall_rank);
  }

  // ---- live lot ----
  const lotRow = await readLiveLot(seasonId);
  const lotPlayerRow = lotRow.player_id
    ? rows.find((p) => p.id === lotRow.player_id)
    : undefined;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const toLotPlayer = (p: any): LotPlayer => ({
    id: p.id,
    full_name: p.full_name,
    auction_category: p.auction_category,
    primary_role: p.primary_role,
    overall_rank: rankMap.get(p.id) ?? null,
    is_marquee: !!p.is_marquee,
    photo_url: p.photo_url ?? null,
    age: p.age ?? null,
    bat_matches: p.bat_matches ?? null,
    runs: p.runs ?? null,
    bat_avg: p.bat_avg ?? null,
    bat_sr: p.bat_sr ?? null,
    wickets: p.wickets ?? null,
    economy: p.economy ?? null,
    bat_index: p.bat_index ?? null,
    bowl_index: p.bowl_index ?? null,
    overall_index: p.overall_index ?? null,
  });

  const lot: LotView = {
    status: lotRow.status,
    base_price: lotRow.base_price,
    current_bid: lotRow.current_bid,
    leading_team_id: lotRow.leading_team_id,
    player: lotPlayerRow ? toLotPlayer(lotPlayerRow) : null,
  };

  const spent = new Map<string, number>();
  const size = new Map<string, number>();
  const cats = new Map<string, Record<string, number>>();
  for (const p of rows) {
    if (!p.team_id) continue;
    spent.set(p.team_id, (spent.get(p.team_id) ?? 0) + (Number(p.sold_price) || 0));
    size.set(p.team_id, (size.get(p.team_id) ?? 0) + 1);
    const cat = normCategory(p.auction_category);
    if (cat) {
      const c = cats.get(p.team_id) ?? {};
      c[cat] = (c[cat] ?? 0) + 1;
      cats.set(p.team_id, c);
    }
  }

  const lotTeams: LotTeam[] = ((teams ?? []) as ConsoleTeam[]).filter(onAuctionBoard).map((t) => ({
    id: t.id,
    name: t.name,
    purse_total: t.purse_total,
    spent: spent.get(t.id) ?? 0,
    squadSize: size.get(t.id) ?? 0,
    catCounts: cats.get(t.id) ?? {},
  }));

  const available = rows.filter((p) => !p.team_id).map(toLotPlayer);

  return (
    <div className="flex flex-col gap-8">
      {/* auction day: the operator works the pad, the hall watches the screen */}
      <div className="flex flex-wrap gap-3">
        <Link href="/admin/auction/pad" className="btn-primary">Open operator pad</Link>
        <Link href="/auction/screen" target="_blank" className="btn-ghost">Big screen ↗</Link>
      </div>
      <LotControl lot={lot} teams={lotTeams} available={available} />
      <AuctionConsole
        teams={((teams ?? []) as ConsoleTeam[]).filter(onAuctionBoard)}
        players={rows as ConsolePlayer[]}
        lastSoldId={lastSell?.player_id ?? null}
      />
    </div>
  );
}
