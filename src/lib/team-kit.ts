import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { privateFile } from "@/lib/owners-private";
import { finalResults } from "@/lib/auction/final-results";
import sll2Pool from "@/lib/auction/sll2-pool.json";

// Team kit (Nikhil, 21 Dec 2026): each franchise's 18 with the name on the jersey (their FATHER's name, asked on the
// registration form), number, T-shirt size, sleeves and lower size, for the kit maker. Defaults come from the
// registration; the team's owners correct them on the portal. One private file per team:
// owners-private/kit/<team key>.json = { rows: { <reg>: KitRow }, extras: ExtraRow[], submittedAt, submittedBy }. Names and sizes only.
// Sizes: chart sizes 28 to 54; the maker's measurements (Downloads/SDLL/Team kit/Jersey Suneja.pdf) run 28 to 44. The form asked
// letters. Mapping (Nikhil, 21 Dec 2026): XS 34, S 36, M 38, L 40, XL 42, XXL 44, 3XL 46, 4XL 48, 5XL 50, 6XL 52. A size saved
// earlier as "3XL"/"4XL" is read through the same mapping. Lowers use the waist mapping in kit-rules.ts (M 30 … 4XL 40). No shorts.
import { type KitRow, type ExtraRow, cleanExtra, toChart, cleanName, cleanNumber, kitProblems, isReady } from "@/lib/kit-rules";
export * from "@/lib/kit-rules";
export type KitPlayer = KitRow & { reg: string; player: string; cat: "A" | "B" | "L"; how: "owner" | "retained" | "bought"; form: { tshirt: string | null; lower: string | null } };
export type TeamKit = { team: string; players: KitPlayer[]; extras: ExtraRow[]; submittedAt: string | null };
export type KitSummary = { team: string; ready: number; total: number; extras: number; submittedAt: string | null };
type Saved = { rows: Record<string, KitRow>; extras?: ExtraRow[]; submittedAt: string | null; submittedBy?: string };

type P = { hid: string; name: string; cat: string; auction: boolean; team?: string; how?: string; hold?: boolean };
const POOL = (sll2Pool as { players: Record<string, P> }).players;
const REG_OF_HALL = new Map(Object.entries(POOL).map(([reg, v]) => [v.hid, reg]));
export const teamKey = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/[^a-z]/g, "");
const cat = (c: string) => (c === "Special" || c === "L" ? "L" : c === "A" ? "A" : "B") as "A" | "B" | "L";
const tidy = (n: string) => {
  const w = n.replace(/[\d/]+(-\d+)*/g, "").trim().split(/\s+/).map((x) => (x.length > 2 && (x === x.toUpperCase() || x === x.toLowerCase()) ? x.charAt(0).toUpperCase() + x.slice(1).toLowerCase() : x));
  if (w.length > 1 && w[w.length - 1].toLowerCase() === w[w.length - 2].toLowerCase()) w.pop();
  return w.join(" ");
};
// The squad as the saved auction record has it: owners and retained players (the locked pool), then every sale.
// A sale the League released is left out; a place on hold too.
async function squads(): Promise<Map<string, { team: string; members: { reg: string; cat: "A" | "B" | "L"; how: KitPlayer["how"] }[] }>> {
  const res = await finalResults();
  const out = new Map<string, { team: string; members: { reg: string; cat: "A" | "B" | "L"; how: KitPlayer["how"] }[] }>();
  if (!res) return out;
  for (const t of res.teams) out.set(teamKey(t.name), { team: t.name, members: [] });
  for (const [reg, p] of Object.entries(POOL)) {
    if (p.auction || !p.team || p.hold) continue;
    out.get(teamKey(p.team))?.members.push({ reg, cat: cat(p.cat), how: p.how === "owner" ? "owner" : "retained" });
  }
  for (const s of res.sales as { pid: string; team: string; cat?: string; released?: boolean }[]) {
    if (s.released) continue;
    const reg = REG_OF_HALL.get(s.pid);
    const t = res.teams.find((x) => x.id === s.team);
    if (reg && t) out.get(teamKey(t.name))?.members.push({ reg, cat: cat(s.cat ?? POOL[reg].cat), how: "bought" });
  }
  return out;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function saved(sb: any, team: string): Promise<Saved> {
  try {
    const f = await privateFile(sb, `kit/${teamKey(team)}.json`);
    if (f) return JSON.parse(await f.text());
  } catch { /* none saved yet */ }
  return { rows: {}, submittedAt: null };
}

export async function loadTeamKit(team: string): Promise<TeamKit | null> {
  const sq = (await squads()).get(teamKey(team));
  if (!sq) return null;
  const sb = createAdminClient() as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  const ids = sq.members.map((m) => m.reg);
  const [{ data }, kit] = await Promise.all([
    sb.from("registrations").select("id, full_name, jersey_name, jersey_number, tshirt_size, lower_size").in("id", ids),
    saved(sb, sq.team),
  ]);
  type R = { id: string; full_name: string; jersey_name: string | null; jersey_number: string | number | null; tshirt_size: string | null; lower_size: string | null };
  const rows = new Map(((data ?? []) as R[]).map((r) => [r.id, r]));
  const order = { owner: 0, retained: 1, bought: 2 };
  const players = sq.members.map((m): KitPlayer => {
    const r = rows.get(m.reg);
    const s = kit.rows[m.reg];
    return {
      reg: m.reg, cat: m.cat, how: m.how, player: tidy(r?.full_name ?? POOL[m.reg]?.name ?? ""),
      name: s?.name ?? cleanName(r?.jersey_name ?? ""),
      number: s?.number ?? cleanNumber(String(r?.jersey_number ?? "")),
      tshirt: s?.tshirt != null ? toChart(s.tshirt) : toChart(r?.tshirt_size),
      sleeves: s?.sleeves ?? "Half",
      lower: s?.lower != null ? toChart(s.lower, "lower") : toChart(r?.lower_size, "lower"),
      at: s?.at, by: s?.by, ok: s?.ok,
      form: { tshirt: r?.tshirt_size ?? null, lower: r?.lower_size ?? null },
    };
  }).sort((a, b) => order[a.how] - order[b.how] || a.player.localeCompare(b.player));
  return { team: sq.team, players, extras: (kit.extras ?? []).map(cleanExtra), submittedAt: kit.submittedAt ?? null };
}

export function withProblems(k: TeamKit) {
  return k.players.map((p) => ({ ...p, problems: kitProblems(p) }));
}

// Every franchise: progress for everyone; the full rows only for an admin (the kit maker's list).
export async function loadLeagueKit(full: boolean): Promise<{ teams: KitSummary[]; sizes: { tshirt: Record<string, number>; lower: Record<string, number> }; rows: (KitPlayer & { team: string })[] | null; extras: (ExtraRow & { team: string })[] | null }> {
  const keys = [...(await squads()).values()].map((s) => s.team).sort();
  const kits = (await Promise.all(keys.map((t) => loadTeamKit(t)))).filter(Boolean) as TeamKit[];
  const tshirt: Record<string, number> = {}, lower: Record<string, number> = {};
  for (const k of kits) for (const p of k.players) {
    if (p.tshirt) tshirt[p.tshirt] = (tshirt[p.tshirt] ?? 0) + 1;
    if (p.lower) lower[p.lower] = (lower[p.lower] ?? 0) + 1;
  }
  // Extra kits count in the size totals, as many times as ordered.
  for (const k of kits) for (const e of k.extras) {
    if (e.tshirt) tshirt[e.tshirt] = (tshirt[e.tshirt] ?? 0) + e.qty;
    if (e.lower) lower[e.lower] = (lower[e.lower] ?? 0) + e.qty;
  }
  return {
    teams: kits.map((k) => ({ team: k.team, ready: withProblems(k).filter((p) => isReady(p.problems)).length, total: k.players.length, extras: k.extras.reduce((a, e) => a + e.qty, 0), submittedAt: k.submittedAt })),
    sizes: { tshirt, lower },
    rows: full ? kits.flatMap((k) => k.players.map((p) => ({ ...p, team: k.team }))) : null,
    extras: full ? kits.flatMap((k) => k.extras.map((e) => ({ ...e, team: k.team }))) : null,
  };
}

export async function writeTeamKit(team: string, change: (k: Saved) => void) {
  const sb = createAdminClient() as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  const k = await saved(sb, team);
  change(k);
  const { error } = await sb.storage.from("owners-private").upload(`kit/${teamKey(team)}.json`, JSON.stringify(k), { upsert: true, contentType: "application/json", cacheControl: "0" });
  if (error) throw new Error(error.message);
}

export async function squadRegs(team: string): Promise<Set<string>> {
  return new Set((await squads()).get(teamKey(team))?.members.map((m) => m.reg) ?? []);
}

// One player's kit row and team, for the player's own link (/kit/<reg>/<token>).
export async function loadPlayerKit(reg: string): Promise<{ team: string; logo: string | null; p: KitPlayer } | null> {
  for (const sq of (await squads()).values()) {
    if (!sq.members.some((m) => m.reg === reg)) continue;
    const k = await loadTeamKit(sq.team);
    const p = k?.players.find((x) => x.reg === reg);
    if (!k || !p) return null;
    const sb = createAdminClient() as any; // eslint-disable-line @typescript-eslint/no-explicit-any
    const { data } = await sb.from("teams").select("logo_url").eq("name", k.team).limit(1);
    return { team: k.team, logo: data?.[0]?.logo_url ?? null, p };
  }
  return null;
}

// For the admin's WhatsApp buttons: each squad player's 10-digit mobile from their registration.
export async function kitPhones(regs: string[]): Promise<Record<string, string>> {
  const sb = createAdminClient() as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  const { data } = await sb.from("registrations").select("id, phone").in("id", regs);
  const out: Record<string, string> = {};
  for (const r of (data ?? []) as { id: string; phone: string | null }[]) {
    const d = (r.phone ?? "").replace(/\D/g, "").slice(-10);
    if (d.length === 10) out[r.id] = d;
  }
  return out;
}
