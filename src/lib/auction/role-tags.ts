import "server-only";
import { privateFile } from "@/lib/owners-private";
import { DEV_FIXTURE } from "@/lib/dev/fake-supabase";

// Role tags (Nikhil, 15 Dec 2026): the job a player does well in the top leagues, e.g. Death bowler #2. Top 10 in the job,
// at most two a player. Built by playful-site scripts/role-tags.mts into owners-private/role-tags.json and read live here,
// so a refresh needs no deploy. Information only: no effect on SPI, category or price. On screen say "top leagues", never
// the league names.
// `where` is set on tags ranked somewhere else: Wicket-keeper uses lifetime figures, ranked "in the pool" (Nikhil, 16 Dec 2026).
export type RoleTag = { k: string; label: string; rank: number; fig: string; where?: string };
type File = { tags?: { m: string | null; ch: string; t: RoleTag[] }[] };

const chId = (link?: string | null) => link?.match(/player-profile\/(\d+)/)?.[1] ?? null;

// Looks a player up by his player_master id, else by the CricHeroes id in his link. A failed read just means no tags.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function loadRoleTags(sb: any): Promise<(p: { master?: string | null; link?: string | null }) => RoleTag[]> {
  if (DEV_FIXTURE) return ({ master, link }) => ((master ?? link ?? "").length % 2 ? [] : [
    { k: "newball", label: "New-ball striker", rank: 2, fig: "8 wickets in overs 1–6, 7 matches" },
    { k: "keeper", label: "Wicket-keeper", rank: 3, fig: "0.65 dismissals a match in his career: 389 stumped, 168 caught behind, 854 matches", where: "in the pool" },
  ]);
  const byMaster = new Map<string, RoleTag[]>(), byCh = new Map<string, RoleTag[]>();
  try {
    const f = await privateFile(sb, "role-tags.json");
    if (f) for (const x of (JSON.parse(await f.text()) as File).tags ?? []) {
      if (x.m) byMaster.set(x.m, x.t);
      if (x.ch) byCh.set(x.ch, x.t);
    }
  } catch {}
  return ({ master, link }) => (master && byMaster.get(master)) || byCh.get(chId(link) ?? "") || [];
}
