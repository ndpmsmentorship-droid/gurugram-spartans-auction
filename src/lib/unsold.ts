import "server-only";
import { finalResults } from "@/lib/auction/final-results";
import { createAdminClient } from "@/lib/supabase/admin";
import { hallPhotos } from "@/lib/hall-photos";
import sll2Pool from "@/lib/auction/sll2-pool.json";

// Unsold players (Nikhil, 21 Dec 2026): everyone in the auction who is in no final squad, for the owners' portal.
// The replacement pool (rule 6.8). Names, category, role and figures only: no phone numbers or emails.
export type UnsoldPlayer = {
  reg: string; name: string; cat: "A" | "B" | "L"; role: string | null; keeper: boolean; u35: boolean; photo: string | null;
  spi: number | null; m: number | null; runs: number | null; avg: number | null; sr: number | null; wk: number | null; econ: number | null;
};
type P = { hid: string; name: string; cat: string; u35: boolean; auction: boolean; role?: string | null; keeper?: boolean;
  spi?: { score: number } | null; stats?: { m: number | null; runs: number | null; avg: number | null; sr: number | null; wk: number | null; econ: number | null } | null };
const POOL = (sll2Pool as { players: Record<string, P> }).players;
const tidy = (n: string) => {
  const w = n.trim().split(/\s+/).map((x) => (x.length > 2 && (x === x.toUpperCase() || x === x.toLowerCase()) ? x.charAt(0).toUpperCase() + x.slice(1).toLowerCase() : x));
  if (w.length > 1 && w[w.length - 1].toLowerCase() === w[w.length - 2].toLowerCase()) w.pop();
  return w.join(" ");
};

export async function loadUnsold(): Promise<UnsoldPlayer[] | null> {
  const res = await finalResults();
  if (!res) return null;
  const sold = new Set(res.sales.map((s) => s.pid)); // trades and League exceptions included; undone sales are not
  const list = Object.entries(POOL).filter(([, p]) => p.auction && !sold.has(p.hid));
  const pics = await hallPhotos(createAdminClient(), list.map(([reg]) => reg)).catch(() => new Map<string, string>());
  return list
    .map(([reg, p]): UnsoldPlayer => ({
      reg, name: tidy(p.name), cat: p.cat === "Special" ? "L" : p.cat === "A" ? "A" : "B", role: p.role && p.role !== "No Stats" ? p.role : null,
      keeper: !!p.keeper, u35: !!p.u35, photo: pics.get(reg) ?? null, spi: p.spi?.score ?? null,
      m: p.stats?.m ?? null, runs: p.stats?.runs ?? null, avg: p.stats?.avg ?? null, sr: p.stats?.sr ?? null, wk: p.stats?.wk ?? null, econ: p.stats?.econ ?? null,
    }))
    .sort((a, b) => "ALB".indexOf(a.cat) - "ALB".indexOf(b.cat) || (b.spi ?? -1) - (a.spi ?? -1) || a.name.localeCompare(b.name));
}
