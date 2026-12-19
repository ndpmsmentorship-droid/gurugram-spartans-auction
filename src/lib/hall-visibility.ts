import "server-only";
import { privateFile } from "@/lib/owners-private";

// Owners see the hall only when the league says so (19 Dec 2026): during a dry run the War Zone, Rivals and the
// secret bid show owners nothing from the hall: no lot, no sales, no secret bid. Admins always see it, for testing.
// The switch is owners-private/hall-visibility.json { "owners": true | false }, so it flips without a deploy.
// No file: owners see the hall (as before). A failed read keeps the last value read, so a storage hiccup never
// flips the auction on or off by itself.
let cache: { at: number; owners: boolean } | null = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function ownersSeeHall(sb: any): Promise<boolean> {
  if (!sb?.storage) return process.env.HALL_OWNERS_HIDDEN !== "1"; // the local preview (no Storage): set by env to test
  if (cache && Date.now() - cache.at < 5_000) return cache.owners;
  try {
    const f = await privateFile(sb, "hall-visibility.json");
    const owners = f ? (JSON.parse(await f.text()) as { owners?: boolean }).owners !== false : true;
    cache = { at: Date.now(), owners };
  } catch {
    cache = { at: Date.now(), owners: cache?.owners ?? true };
  }
  return cache.owners;
}
