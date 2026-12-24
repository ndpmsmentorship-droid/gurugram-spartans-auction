import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { privateFile } from "@/lib/owners-private";
import { finalResults } from "@/lib/auction/final-results";
import { hallPhotos } from "@/lib/hall-photos";
import { AGE_BAND_OVERRIDE, AGE_CUTOFF, AGE_EXCEPTION, type AgeBand } from "@/lib/auction/owner-pool";
import { SLL2_RULES } from "@/lib/auction/rules";
import { matchReels, parseFolder } from "@/lib/reel-match";
import sll2Pool from "@/lib/auction/sll2-pool.json";

// My squad (Nikhil, 20 Dec 2026): a franchise's own final squad, with each player's WhatsApp, email and auction reel,
// so owners can reach their players. The caller (war-room/page.tsx) asks only for the signed-in owner's own team, or
// for an admin: one team's phone numbers and emails never reach another team's browser. Nothing here is in git.
export type SquadPlayer = {
  reg: string; name: string; cat: "A" | "B" | "L"; role: string | null; keeper: boolean; band: AgeBand | null; ageEx?: boolean; // league age exception: plays as 40+ (no age shown)
  how: "owner" | "retained" | "bought"; price: number | null; photo: string | null;
  phone: string | null; email: string | null; reel: string | null;
  ch: string | null; // public CricHeroes profile (cricheroes.com/.in or chshare.link only): the name links to it (Nikhil, 24 Dec 2026)
  hold: boolean; // place not confirmed by the League yet: listed, not counted, no contact details
  note: string | null; // a League change after the night (21 Dec 2026): a trade or an exception, shown in place of "Bought"
};
export type MySquad = { team: string; count: number; spent: number; left: number; purse: number; players: SquadPlayer[] };

type P = { hid: string; name: string; cat: string; u35: boolean; auction: boolean; role?: string | null; keeper?: boolean; team?: string; how?: string; hold?: boolean };
const POOL = (sll2Pool as { players: Record<string, P> }).players;
const REG_OF_HALL = new Map(Object.entries(POOL).map(([reg, v]) => [v.hid, reg]));
// The master record's link first (kept up to date), then the one typed on the registration form.
const chUrl = (...xs: (string | null | undefined)[]) => {
  for (const x of xs) {
    const t = (x ?? "").trim();
    if (!t) continue;
    try {
      const h = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
      if (/(^|\.)(cricheroes\.(com|in)|chshare\.link)$/i.test(h.hostname)) return `https://${h.hostname}${h.pathname}${h.search}`;
    } catch {}
  }
  return null;
};
const key = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/[^a-z]/g, "");
const cat = (c: string) => (c === "Special" || c === "L" ? "L" : c === "A" ? "A" : "B") as "A" | "B" | "L";
// Names as typed in the form: capitals fixed, a date of birth typed after the name dropped.
const tidy = (n: string) =>
  n.replace(/[\d/]+(-\d+)*/g, "").trim().split(/\s+/).map((w) => (w.length > 2 && (w === w.toUpperCase() || w === w.toLowerCase()) ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w)).join(" ");

function bandOf(dob: string | null, master: string | null): AgeBand | null {
  if (master && AGE_BAND_OVERRIDE[master]) return AGE_BAND_OVERRIDE[master];
  if (!dob) return null;
  const b = new Date(dob), c = new Date(AGE_CUTOFF);
  if (Number.isNaN(b.getTime())) return null;
  const y = c.getFullYear() - b.getFullYear() - (c.getMonth() < b.getMonth() || (c.getMonth() === b.getMonth() && c.getDate() < b.getDate()) ? 1 : 0);
  return y < 35 ? "Under 35" : y < 40 ? "35–39" : "40+";
}

// Reels are uploaded to one Drive folder (sub-folders allowed). owners-private/reels.json: { folder: "<id>",
// links: { "<registration id>": "<url>" } }; a link there wins, for a file whose name does not match its player.
let reelCache: { at: number; map: Map<string, string> } | null = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function reels(sb: any): Promise<Map<string, string>> {
  if (reelCache && Date.now() - reelCache.at < 5 * 60_000) return reelCache.map;
  try {
    const f = await privateFile(sb, "reels.json");
    const cfg = f ? (JSON.parse(await f.text()) as { folder?: string; links?: Record<string, string> }) : {};
    const files: { name: string; url: string }[] = [];
    const signal = AbortSignal.timeout(5000);
    let level = cfg.folder ? [cfg.folder] : [];
    for (let depth = 0; depth < 3 && level.length; depth++) {
      const got = await Promise.all(level.slice(0, 40).map(async (id) => {
        const r = await fetch(`https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(id)}`, { cache: "no-store", signal });
        if (!r.ok) throw new Error(`drive ${r.status}`);
        return parseFolder(await r.text());
      }));
      files.push(...got.flatMap((g) => g.files));
      level = got.flatMap((g) => g.folders);
    }
    const map = matchReels(files, Object.entries(POOL).map(([reg, p]) => ({ reg, name: tidy(p.name) })));
    for (const [reg, url] of Object.entries(cfg.links ?? {})) if (/^https:\/\//.test(url)) map.set(reg, url);
    reelCache = { at: Date.now(), map };
  } catch {
    // Drive slow or down: keep what we had, and ask again in a minute
    reelCache = { at: Date.now() - 4 * 60_000, map: reelCache?.map ?? new Map() };
  }
  return reelCache.map;
}

export async function loadMySquad(team: string): Promise<MySquad | null> {
  const res = await finalResults();
  const tot = res?.teams.find((t) => key(t.name) === key(team));
  if (!res || !tot) return null;
  type Base = Pick<SquadPlayer, "reg" | "cat" | "how" | "price" | "hold"> & { note?: string | null };
  const base: Base[] = Object.entries(POOL)
    .filter(([, p]) => !p.auction && key(p.team) === key(team))
    .map(([reg, p]) => ({ reg, cat: cat(p.cat), how: p.how === "owner" ? ("owner" as const) : ("retained" as const), price: SLL2_RULES.base[p.cat as keyof typeof SLL2_RULES.base] ?? null, hold: !!p.hold }));
  for (const s of res.sales) {
    const reg = s.team === tot.id ? REG_OF_HALL.get(s.pid) : undefined;
    const x = s as typeof s & { via?: string; fromTeam?: string; origPrice?: number; nonPlaying?: boolean };
    const note = x.via === "league trade" ? `Traded from ${x.fromTeam ?? "another franchise"}` : x.via === "league exception" ? `League exception${x.nonPlaying ? " · non-playing" : ""}` : null;
    if (reg) base.push({ reg, cat: cat(s.cat ?? POOL[reg].cat), how: "bought", price: x.via === "league trade" ? x.origPrice ?? s.price : s.price, hold: false, note });
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = createAdminClient() as any;
  const ids = base.map((b) => b.reg);
  const [{ data }, pics, clips] = await Promise.all([
    sb.from("registrations").select("id, full_name, phone, email, dob, master_id, cricheroes_link").in("id", ids),
    hallPhotos(sb, ids),
    reels(sb),
  ]);
  type Row = { id: string; full_name: string; phone: string | null; email: string | null; dob: string | null; master_id: string | null; cricheroes_link: string | null };
  const rows = new Map(((data ?? []) as Row[]).map((r) => [r.id, r]));
  const mids = [...rows.values()].map((r) => r.master_id).filter(Boolean);
  const { data: ms } = mids.length ? await sb.from("player_master").select("id, dob, cricheroes_link").in("id", mids) : { data: [] };
  const masters = new Map(((ms ?? []) as { id: string; dob: string | null; cricheroes_link: string | null }[]).map((m) => [m.id, m]));
  const dobs = new Map([...masters.values()].map((m) => [m.id, m.dob]));
  const order = { owner: 0, retained: 1, bought: 2 };
  const players = base
    .map((b): SquadPlayer => {
      const r = rows.get(b.reg), p = POOL[b.reg];
      const phone = (r?.phone ?? "").replace(/\D/g, "").slice(-10);
      const mail = (r?.email ?? "").trim();
      return {
        ...b, note: b.note ?? null, name: tidy(r?.full_name ?? p.name), role: p.role && p.role !== "No Stats" ? p.role : null, keeper: !!p.keeper,
        band: bandOf(r?.dob ?? dobs.get(r?.master_id ?? "") ?? null, r?.master_id ?? null), ageEx: AGE_EXCEPTION.has(r?.master_id ?? ""), photo: pics.get(b.reg) ?? null,
        phone: !b.hold && phone.length === 10 ? phone : null, email: !b.hold && mail.includes("@") ? mail : null,
        reel: b.hold ? null : clips.get(b.reg) ?? null,
        ch: chUrl(masters.get(r?.master_id ?? "")?.cricheroes_link, r?.cricheroes_link),
      };
    })
    .sort((a, b) => Number(a.hold) - Number(b.hold) || order[a.how] - order[b.how] || (b.price ?? 0) - (a.price ?? 0) || a.name.localeCompare(b.name));
  return { team: tot.name, count: tot.count, spent: tot.spent, left: tot.left, purse: tot.purse ?? tot.spent + tot.left, players };
}
