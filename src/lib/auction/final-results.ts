import "server-only";
import { privateFile } from "@/lib/owners-private";
import { createAdminClient } from "@/lib/supabase/admin";
import type { HallSale, HallTeam } from "@/lib/hall";

// The SLL-2 auction is over (19 Dec 2026). The hall laptop is off, and its live copy counts only while it runs
// (src/lib/hall.ts), so the portal reads the saved record of the night instead: every sale and each team's totals,
// exactly as the hall had them, with no links. One private file: owners-private/auction-results-2026-12-19.json.
// The "-final" copy has the League's changes after the night (its `adjustments`): Wasim Ahmed confirmed with Goa Monks
// (Nikhil, 21 Dec 2026, a seventh Category A player by exception) and Yogesh Pushkarna with Gurugram Gladiators.
const FILE = "auction-results-2026-12-19-final.json";
// changes: the League's squad changes after the night (trades, exceptions), newest last, shown on the Rivals tab.
export type SquadChange = { at: string; teams: string[]; kind: string; title: string; detail: string };
export type FinalResults = { teams: Omit<HallTeam, "tender" | "local">[]; sales: HallSale[]; changes?: SquadChange[] };
let cache: { at: number; data: FinalResults } | null = null;

export async function finalResults(): Promise<FinalResults | null> {
  if ((process.env.HALL_SEASON?.trim() || "live") !== "live") return null; // a test hall season
  if (cache && Date.now() - cache.at < 5 * 60_000) return cache.data;
  try {
    const f = await privateFile(createAdminClient(), FILE);
    const j = f ? (JSON.parse(await f.text()) as FinalResults) : null;
    // A sale the League later undid (a trade, 21 Dec 2026) stays in the file as history, marked `released`; the
    // squads read the trade entry that replaced it (via "league trade").
    if (j?.teams?.length && j.sales?.length) cache = { at: Date.now(), data: { teams: j.teams, sales: j.sales.filter((s) => !(s as { released?: boolean }).released), changes: j.changes ?? [] } };
  } catch {
    /* keep the last copy read */
  }
  return cache?.data ?? null;
}
