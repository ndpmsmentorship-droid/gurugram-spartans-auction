"use client";

// Browser side of the hall link (see src/lib/hall.ts). One request every few seconds, shared by the
// War Zone, the Plan tab and the blue Secret bid button.

export type HallSold = { key: string; reg?: string | null; name: string | null; team_id: string; team?: string | null; sold_price: number; at?: number | null };
export type HallView = {
  via: string;
  final?: boolean; // the auction is over: this is the saved result, not the live hall
  tender: { team: string; url: string; open: boolean; player: string | null } | null;
  sold: HallSold[];
  lot?: { reg: string | null; name: string | null; bid: number | null; leader_team_id: string | null; tender: boolean; phase?: string; demo?: boolean; photo?: string | null; cat?: string | null; result?: { team_id: string | null; team: string | null; price: number } | null } | null;
  teams?: HallTeamTotals[];
} | null;
export type HallTeamTotals = { team_id: string; count: number; spent: number; purse: number | null; A: number; B: number; L: number; u35: number };

import { createClient } from "@/lib/supabase/client";

let last: { at: number; data: HallView } | null = null;

// The instant the hall changes (18 Dec 2026): /api/hall/push bumps hall_live_tick, and every list on the page that
// asked to hear about it fetches the hall again at once. The polls stay as the safety net. One channel per page.
const listeners = new Set<() => void>();
let channel: unknown = null;
let lastSeq = 0;
function fire(seq?: number) {
  if (typeof seq === "number") { if (seq <= lastSeq) return; lastSeq = seq; }
  last = null; // the next getHall() asks the server, not the cache
  listeners.forEach((f) => f());
}
export function onHallChange(cb: () => void): () => void {
  listeners.add(cb);
  if (!channel) {
    channel = createClient()
      .channel("hall-live")
      // Two ways in (19 Dec 2026): the broadcast from /api/hall/push arrives first (about a tenth of a second); the
      // tick row's change event is the steady backup. Each push is passed on once, whichever arrives first.
      .on("broadcast", { event: "tick" }, (m: { payload?: { seq?: number } }) => fire(m.payload?.seq))
      .on("postgres_changes", { event: "*", schema: "public", table: "hall_live_tick" }, (m: { new?: { seq?: number } }) => fire(m.new?.seq))
      .subscribe();
  }
  return () => { listeners.delete(cb); };
}
let inflight: Promise<HallView> | null = null;

export async function getHall(team?: string): Promise<HallView> {
  if (last && Date.now() - last.at < 2500) return last.data;
  inflight ??= (async () => {
    try {
      const q = team ? `?team=${encodeURIComponent(team)}` : "";
      const r = await fetch(`/spartansscout/api/hall${q}`, { cache: "no-store" });
      const data = r.ok ? (((await r.json()) as { hall: HallView }).hall ?? null) : null;
      last = { at: Date.now(), data };
      return data;
    } catch {
      return last?.data ?? null;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

const nameKey = (n: string | null | undefined) => (n ?? "").toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z]/g, "");

// Adds the hall's sales to the rows the portal read from its own database ({ id, team_id, sold_price, ... } for
// sold players). Each hall sale marks exactly one player in the component's own list (the first with that name),
// so a person imported twice is never counted twice. A sale already in the database is left as it is.
export function withHallSales<R extends { id: string; team_id: string | null; sold_price: number | null }>(
  rows: R[],
  list: { id: string; full_name: string; team_id: string | null; reg_id?: string | null }[],
  hall: HallView,
  extra?: Partial<R>,
): R[] {
  if (!hall?.sold.length) return rows;
  const have = new Set(rows.map((r) => r.id));
  const byKey = new Map<string, string>();
  const byReg = new Map<string, string>();
  const byKeyNoReg = new Map<string, string>(); // rows we could not tie to a registration
  for (const p of list) {
    const k = nameKey(p.full_name); if (k && !byKey.has(k)) byKey.set(k, p.id);
    if (p.reg_id && !byReg.has(p.reg_id)) byReg.set(p.reg_id, p.id);
    else if (!p.reg_id && k && !byKeyNoReg.has(k)) byKeyNoReg.set(k, p.id);
  }
  const out = [...rows];
  for (const s of hall.sold) {
    // By registration (exact). The name only for a row that has no registration, or a sale the hall could not tie
    // to one — so a namesake is never marked sold for someone else.
    const id = s.reg ? byReg.get(s.reg) ?? byKeyNoReg.get(s.key) : byKey.get(s.key);
    if (!id || have.has(id)) continue;
    out.push({ id, team_id: s.team_id, sold_price: s.sold_price, ...(extra ?? {}) } as R);
    have.add(id);
  }
  return out;
}
