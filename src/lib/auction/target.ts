import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Which teams the auction surfaces (board, console, my-team, owner logins) run
 * on — the ONE switch for the whole app.
 *
 * The SDLL Season 2 portal is the product, so these now resolve to the active
 * SDLL season's Group A/B franchises. They previously pointed at the archived
 * SARDA S6 season, which meant renaming an SDLL team changed nothing on the
 * board.
 *
 * SDLL players were imported clean-slate with no stats, so the squads
 * themselves are borrowed from the SARDA archive via `teams.source_team_id`
 * (see supabase/team_source_schema.sql and ./roster.ts). The SARDA data is
 * never modified — Gurugram Spartans are still playing that season.
 */
// "USCL" = the Urban Sports Champions League franchises (one group of 14).
export const AUCTION_DIVISIONS = ["Group A", "Group B", "USCL"];
// Owner-facing pages (owners' home, Plan, Live pool) also know the "Demo" division: the Demo XI team
// behind the shared demo login (Nikhil, 27 Nov 2026). Never on the board, console or admin lists.
export const DEMO_DIVISION = "Demo";
export const OWNER_DIVISIONS = [...AUCTION_DIVISIONS, DEMO_DIVISION];

// Teams that play the season but sit out the auction board and console for now (Nikhil, 4 Dec 2026):
// the two Diplomat teams don't take part in the auction, and "(name TBA)" placeholders aren't real yet.
// Delhi Expat CC = the first diplomats' team (was "Diplomats 1", named 15 Dec 2026);
// The Diplomats CC = the second (was "Diplomats 2", named 16 Dec 2026).
// They keep their owner logins, portal and fixtures. Rename a placeholder and it joins the board by itself.
export function onAuctionBoard(t: { name?: string | null }): boolean {
  const n = t.name ?? "";
  return !/^((the )?diplomats|delhi expat)\b/i.test(n) && !/\(name tba\)/i.test(n);
}

export async function getAuctionSeasonId(): Promise<string | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = createAdminClient() as unknown as { from: (t: string) => any };
  const { data } = await sb
    .from("seasons")
    .select("id, name")
    .eq("is_active", true)
    .limit(1);
  return data?.[0]?.id ?? null;
}
