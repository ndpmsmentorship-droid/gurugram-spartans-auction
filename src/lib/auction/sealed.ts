import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { privateFile } from "@/lib/owners-private";
import { DEV_FIXTURE } from "@/lib/dev/fake-supabase";
import { readLiveLot } from "@/lib/auction/read";
import type { SealedPublic, SealedResult, SealedTeam } from "@/lib/auction/sealed-rules";

// The secret tender's record. Every step is a NEW file in the private bucket and is never rewritten:
//   sealed/<season>/<tender id>/open.json          who, what, until when
//                              /extend-<ms>.json   more time
//                              /team-<team id>.json  one team's figure (a second upload is refused = the lock)
//                              /revealed.json      the figures, lowest to highest
//                              /drawn.json         the lucky-draw winner of a tie
//                              /closed.json        sold or cancelled
// Who has sent a figure is read from the file NAMES, so nothing that runs before the reveal ever opens a figure.
// Storage, not a table, because it needs no SQL run and the bucket is readable by the server only.

const BUCKET = "owners-private";
type Opened = { player_id: string; putUp: number; player: string; category: string | null; min: number; max: number; teams: SealedTeam[]; endsAt: number };
type Revealed = { at: number; results: SealedResult[] };

// local design preview: the same store in memory (pinned, see dev/live-lot.ts)
const g = globalThis as unknown as { __sealed?: Map<string, string> };
const mem = (g.__sealed ??= new Map());

/* eslint-disable @typescript-eslint/no-explicit-any */
const bucket = () => (createAdminClient() as any).storage.from(BUCKET);

async function names(prefix: string, newestFirst = false): Promise<string[]> {
  if (DEV_FIXTURE) {
    const out = new Set<string>();
    for (const k of mem.keys()) if (k.startsWith(prefix + "/")) out.add(k.slice(prefix.length + 1).split("/")[0]);
    const a = [...out].sort();
    return newestFirst ? a.reverse() : a;
  }
  const { data, error } = await bucket().list(prefix, { limit: 100, sortBy: { column: "name", order: newestFirst ? "desc" : "asc" } });
  if (error) throw new Error(error.message);
  return (data ?? []).map((f: { name: string }) => f.name);
}

// Files never change once written, so one read per server instance is enough.
const cache = new Map<string, unknown>();
async function read<T>(path: string): Promise<T | null> {
  if (cache.has(path)) return cache.get(path) as T;
  const text = DEV_FIXTURE ? (mem.get(path) ?? null) : ((await (await privateFile(createAdminClient(), path))?.text()) ?? null);
  if (text == null) return null;
  const v = JSON.parse(text) as T;
  // a team's figure is never kept in memory
  if (!/\/team-/.test(path)) {
    if (cache.size > 300) cache.clear();
    cache.set(path, v);
  }
  return v;
}

/** Writes a new file. "exists" = it was already there and has NOT been changed. */
async function write(path: string, body: unknown): Promise<"ok" | "exists"> {
  const text = JSON.stringify(body);
  if (DEV_FIXTURE) {
    if (mem.has(path)) return "exists";
    mem.set(path, text);
    return "ok";
  }
  const { error } = await bucket().upload(path, new Blob([text], { type: "application/json" }), { upsert: false, contentType: "application/json" });
  if (!error) return "ok";
  if (String(error.statusCode ?? "") === "409" || /exist|duplicate/i.test(error.message)) return "exists";
  throw new Error(error.message);
}

export type Tender = Opened & { id: string; dir: string; files: string[]; sent: Set<string>; revealed: Revealed | null; drawn: { team: string } | null };

/** The id of the live lot's "put up" event: a tender belongs to one put-up, so an old one can never come back. */
export async function putUpId(seasonId: string, playerId: string): Promise<number | null> {
  const sb = createAdminClient() as any;
  const { data } = await sb.from("auction_event").select("id, kind, player_id").eq("season_id", seasonId).eq("player_id", playerId).eq("kind", "put_up").order("id", { ascending: false }).limit(1);
  return data?.[0]?.id ?? null;
}

/** The tender on the live lot, or null. */
export async function readTender(seasonId: string): Promise<{ live: boolean; tender: Tender | null }> {
  const lot = await readLiveLot(seasonId);
  if (lot.status !== "live" || !lot.player_id) return { live: false, tender: null };
  const root = `sealed/${seasonId}`;
  const id = (await names(root, true))[0];
  if (!id) return { live: true, tender: null };
  const dir = `${root}/${id}`;
  const files = await names(dir);
  if (files.includes("closed.json") || !files.includes("open.json")) return { live: true, tender: null };
  const open = await read<Opened>(`${dir}/open.json`);
  if (!open || open.player_id !== lot.player_id || open.putUp !== (await putUpId(seasonId, lot.player_id))) return { live: true, tender: null };
  const extended = files.map((f) => Number(f.match(/^extend-(\d+)\.json$/)?.[1] ?? 0));
  const [revealed, drawn] = await Promise.all([
    files.includes("revealed.json") ? read<Revealed>(`${dir}/revealed.json`) : null,
    files.includes("drawn.json") ? read<{ team: string }>(`${dir}/drawn.json`) : null,
  ]);
  const sent = new Set(files.map((f) => f.match(/^team-(.+)\.json$/)?.[1]).filter((x): x is string => !!x));
  return { live: true, tender: { ...open, endsAt: Math.max(open.endsAt, ...extended), id, dir, files, sent, revealed, drawn } };
}

export async function openTender(seasonId: string, t: Opened): Promise<void> {
  // the id sorts by time, so the newest is always first in the list
  const id = `${String(Date.now()).padStart(15, "0")}-${Math.random().toString(36).slice(2, 8)}`;
  await write(`sealed/${seasonId}/${id}/open.json`, t);
}
export const extendTo = (t: Tender, endsAt: number) => write(`${t.dir}/extend-${endsAt}.json`, {});
export const saveFigure = (t: Tender, teamId: string, v: { amount: number; by: string; at: number; paper?: boolean }) => write(`${t.dir}/team-${teamId}.json`, v);
export const ownFigure = (t: Tender, teamId: string) => read<{ amount: number; paper?: boolean }>(`${t.dir}/team-${teamId}.json`);
export const saveDraw = (t: Tender, teamId: string) => write(`${t.dir}/drawn.json`, { team: teamId, at: Date.now() });
export const closeTender = (t: Tender, how: "sold" | "cancelled", note?: unknown) => write(`${t.dir}/closed.json`, { how, at: Date.now(), note });

/** Opens every figure, once, and fixes the result. */
export async function reveal(t: Tender): Promise<void> {
  const got = await Promise.all(
    t.teams.filter((x) => t.sent.has(x.id)).map(async (team) => {
      const f = await ownFigure(t, team.id);
      if (!f) throw new Error(`Couldn't open ${team.name}'s figure. Try Reveal again.`);
      return { team, amount: f.amount, ...(f.paper ? { paper: true } : {}) } as SealedResult;
    }),
  );
  got.sort((a, b) => a.amount - b.amount || a.team.name.localeCompare(b.team.name));
  await write(`${t.dir}/revealed.json`, { at: Date.now(), results: got } satisfies Revealed);
}

export function outcome(t: Tender): { winner: SealedResult | null; tied: SealedTeam[] } {
  const r = t.revealed?.results ?? [];
  if (!r.length) return { winner: null, tied: [] };
  const top = r[r.length - 1].amount;
  const best = r.filter((x) => x.amount === top);
  if (best.length === 1) return { winner: best[0], tied: [] };
  return { winner: best.find((x) => x.team.id === t.drawn?.team) ?? null, tied: best.map((x) => x.team) };
}

export function publicView(t: Tender): SealedPublic {
  return {
    id: t.id,
    status: t.revealed ? "revealed" : "open",
    player: t.player,
    category: t.category,
    min: t.min,
    max: t.max,
    teams: t.teams.map((x) => ({ ...x, in: t.sent.has(x.id) })),
    endsAt: t.endsAt,
    now: Date.now(),
    results: t.revealed?.results ?? null,
    revealedAt: t.revealed?.at ?? null,
    ...outcome(t),
    drawn: !!t.drawn,
  };
}

/** Purse left and squad size, from the same rows the board uses. */
export async function teamMoney(teamId: string): Promise<{ left: number; size: number; purse: number }> {
  const sb = createAdminClient() as any;
  const [{ data: team }, { data: squad }] = await Promise.all([
    sb.from("teams").select("id, purse_total").eq("id", teamId).maybeSingle(),
    sb.from("scout_players").select("id, sold_price").eq("team_id", teamId),
  ]);
  const purse = Number(team?.purse_total) || 0;
  const rows = (squad ?? []) as { sold_price: number | null }[];
  return { purse, size: rows.length, left: purse - rows.reduce((s, p) => s + (Number(p.sold_price) || 0), 0) };
}
