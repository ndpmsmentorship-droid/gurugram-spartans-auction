"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PoolEntry, PoolStatus } from "@/lib/auction/owner-pool";
import { usePool } from "./LivePool";
import { POOL_LOCKED } from "@/lib/auction/recommend-rules";
import { ownerClipsUrl } from "@/lib/scout/clips";
import s from "./PoolAnalytics.module.css";

// The Plan tab (Nikhil, 3 Dec 2026): pool analytics and the squad builder on one page. It replaces
// the earlier DreamXII builder (git history). Every CricHeroes number becomes a sortable ratio;
// the owner taps a slot, the pool is ranked for that role (Fit), and "+ Add" puts a player in.
// The squad saves to the same place as before (api/owner-xii + this device), so squads carry over.

type Kind = "open" | "top" | "mid" | "wk" | "fin" | "ar" | "pace" | "spin" | "bowl" | "any";
type Group = "top" | "middle" | "lower" | "bowl" | "bench";
export const SLOTS: { kind: Kind; label: string; group: Group }[] = [
  { kind: "open", label: "Opener", group: "top" },
  { kind: "open", label: "Opener", group: "top" },
  { kind: "top", label: "No. 3", group: "top" },
  { kind: "mid", label: "No. 4", group: "middle" },
  { kind: "mid", label: "No. 5", group: "middle" },
  { kind: "wk", label: "No. 6 · keeper", group: "middle" },
  { kind: "fin", label: "No. 7 · finisher", group: "lower" },
  { kind: "ar", label: "No. 8 · all-rounder", group: "lower" },
  { kind: "ar", label: "No. 9 · all-rounder", group: "lower" },
  { kind: "pace", label: "No. 10 · pace", group: "bowl" },
  { kind: "spin", label: "No. 11 · spin", group: "bowl" },
  { kind: "bowl", label: "No. 12 · bowler", group: "bowl" },
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ kind: "any" as Kind, label: `Bench ${n}`, group: "bench" as Group })),
];
export const XII = 12;
export const GROUPS: [Group, string, string][] = [
  ["top", "Top-order batters", "#2563eb"],
  ["middle", "Middle-order batters", "#b7791f"],
  ["lower", "Lower-order hitters", "#7c3aed"],
  ["bowl", "Bowlers", "#2e7d50"],
  ["bench", "Bench · 6 more for the squad of 18", "#64748b"],
];
const PIN = ["#bc2423", "#1f4a9a", "#8c6008", "#2e7d50"];
const SPIN = /spin|off.?break|leg.?break|orthodox|chinaman|googly|slow left/i;
const PACE = /fast|medium|pace|seam|swing/i;
const STAGE: Record<PoolStatus, string> = { pool: "In the pool", fee_pending: "Being vetted", profiling_pending: "Being vetted", new: "Being vetted", unpaid: "Payment pending", rejected: "Rejected" };

const norm = (x: string | null | undefined) => (x ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
const keyOf = (profileId: string, team: string) => `sll-xii:${profileId}:${norm(team)}`;
const empty = () => SLOTS.map(() => null as string | null);
const pad = (a: (string | null)[]) => [...a, ...empty()].slice(0, SLOTS.length);
function readSlots(k: string) {
  try {
    const v = JSON.parse(localStorage.getItem(k) ?? "null");
    return Array.isArray(v) ? pad(v) : empty();
  } catch {
    return empty();
  }
}

// ---- derived numbers -------------------------------------------------------------------------
type Row = PoolEntry & { roleN: string; d: Record<string, number | null> };
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const div = (a: number | null, b: number | null) => (a == null || b == null || !b ? null : a / b);
const ballsOf = (o: number | null) => (o == null ? null : Math.floor(o) * 6 + Math.round((o - Math.floor(o)) * 10));
function roleN(p: PoolEntry) {
  if (p.keeper) return "Keeper";
  if (/all.?rounder/i.test(p.role) && !/not an all.?rounder/i.test(p.role)) return "All-rounder";
  const r = p.role.toLowerCase();
  if (/bowl|spin|pace|fast|medium/.test(r) && !/bat/.test(r)) return "Bowler";
  if (/bowl/.test(r) && /bat/.test(r)) return "Batter";
  return /bat/.test(r) ? "Batter" : "Not given";
}
function derive(p: PoolEntry): Row {
  const c = (p.cs ?? {}) as Record<string, unknown>;
  const g = (k: string) => n(c[k]);
  const runs = g("runs"), sr = g("bat_sr"), inn = g("innings"), m = g("matches");
  const f4 = g("fours"), f6 = g("sixes"), bf = runs != null && sr ? (runs * 100) / sr : null;
  const balls = ballsOf(g("overs")), bF = g("bowl_fours"), bS = g("bowl_sixes"), bc = bF != null ? bF + (bS ?? 0) : null;
  const fd = (g("catches") ?? 0) + (g("caught_behind") ?? 0) + (g("stumpings") ?? 0) + (g("run_outs") ?? 0);
  const won = g("bat_won"), lost = g("bat_lost"), wk = g("wickets");
  const d: Record<string, number | null> = {
    matches: m, innings: inn, runs, bat_avg: g("bat_avg"), bat_sr: sr, overs: g("overs"), wickets: wk,
    economy: g("economy"), bowl_avg: g("bowl_avg"), bowl_sr: g("bowl_sr"), catches: g("catches"), caught_behind: g("caught_behind"),
    stumpings: g("stumpings"), captain_matches: g("captain_matches"), captain_win_pct: g("captain_win_pct"),
    rpi: div(runs, inn),
    batIdx: g("bat_avg") != null && sr != null ? (g("bat_avg")! * sr) / 100 : null,
    bdryPct: f4 != null && runs ? ((f4 * 4 + (f6 ?? 0) * 6) / runs) * 100 : null,
    bpb: f4 != null ? div(bf, f4 + (f6 ?? 0)) : null,
    six_i: div(f6, inn),
    r30: g("thirties") != null ? (div((g("thirties") ?? 0) + (g("fifties") ?? 0) + (g("hundreds") ?? 0), inn) ?? 0) * 100 : null,
    r50: g("fifties") != null ? (div((g("fifties") ?? 0) + (g("hundreds") ?? 0), inn) ?? 0) * 100 : null,
    duckPct: g("ducks") != null ? (div(g("ducks"), inn) ?? 0) * 100 : null,
    noPct: g("not_outs") != null ? (div(g("not_outs"), inn) ?? 0) * 100 : null,
    win: won != null && lost != null && won + lost ? (won / (won + lost)) * 100 : null,
    wpi: div(wk, g("bowl_innings")),
    bowlIdx: g("bowl_avg") != null && g("economy") != null ? g("bowl_avg")! * g("economy")! : null,
    dotPct: g("dot_balls") != null && balls ? (g("dot_balls")! / balls) * 100 : null,
    bcPct: bc != null && balls ? (bc / balls) * 100 : null,
    bpbc: bc ? div(balls, bc) : null,
    bcRunsPct: bF != null && g("bowl_runs") ? ((bF * 4 + (bS ?? 0) * 6) / g("bowl_runs")!) * 100 : null,
    xpo: g("wides") != null && balls ? ((g("wides") ?? 0) + (g("noballs") ?? 0)) / (balls / 6) : null,
    haul: g("three_w") != null ? (div((g("three_w") ?? 0) + (g("five_w") ?? 0), g("bowl_innings")) ?? 0) * 100 : null,
    fdm: div(fd, m),
    cpm: div(g("catches"), m),
    wkm: g("caught_behind") != null ? div((g("caught_behind") ?? 0) + (g("stumpings") ?? 0), m) : null,
    ro: g("run_outs") != null ? (g("run_outs") ?? 0) + (g("assisted_run_outs") ?? 0) : null,
    batPart: div(runs, m),
    bowlPart: m ? (20 * (wk ?? 0)) / m : null,
    ppm: runs != null && m ? (runs + 20 * (wk ?? 0) + 10 * fd) / m : null,
  };
  return { ...p, roleN: roleN(p), d };
}
// How well he suits a slot (same formula as the old Plan builder): batting = runs a match × strike rate
// (finishers weigh strike rate twice), bowling = wickets a match × 25 × 9 ÷ economy, keepers add dismissals.
function fit(p: Row, kind: Kind): number {
  const d = p.d, m = d.matches ?? 0;
  if (m < 20) return 0;
  const rpm = (d.runs ?? 0) / m, sr = (d.bat_sr ?? 100) / 100, wpm = (d.wickets ?? 0) / m, econ = Math.max(5, d.economy ?? 9);
  const bat = rpm * sr, bowl = wpm * 25 * (9 / econ);
  switch (kind) {
    case "open": case "top": return bat * ((d.bat_avg ?? 0) > 20 ? 1.1 : 1);
    case "mid": return bat;
    case "fin": return rpm * sr * sr;
    case "wk": return p.keeper ? bat + (((d.caught_behind ?? 0) + (d.stumpings ?? 0)) / m) * 12 : 0;
    case "ar": return wpm >= 0.4 && rpm >= 10 ? bat + bowl : 0;
    case "pace": return PACE.test(p.role) && !SPIN.test(p.role) ? bowl : 0;
    case "spin": return SPIN.test(p.role) ? bowl : 0;
    case "bowl": return bowl;
    default: return Math.max(bat, bowl, wpm >= 0.4 && rpm >= 10 ? bat + bowl : 0);
  }
}

// ---- views -------------------------------------------------------------------------------------
type Col = { k: string; l: string; f: number; g: string; lower?: boolean; t?: string };
type View = { key: string; name: string; min: string; minLbl: string; minDef: number; x: { k: string; l: string }; y: { k: string; l: string }; hint: string; sort: string; cols: Col[] };
const VIEWS: View[] = [
  { key: "bat", name: "Batting", min: "innings", minLbl: "Min innings", minDef: 20, x: { k: "bat_avg", l: "Batting average" }, y: { k: "bat_sr", l: "Strike rate" }, hint: "Top right scores big and fast. Dashed lines mark the median.", sort: "batIdx",
    cols: [
      { k: "innings", l: "Inns", f: 0, g: "Volume" }, { k: "runs", l: "Runs", f: 0, g: "Volume" }, { k: "rpi", l: "Runs/inn", f: 1, g: "Volume", t: "Runs ÷ innings" },
      { k: "bat_avg", l: "Avg", f: 2, g: "Rate" }, { k: "bat_sr", l: "SR", f: 1, g: "Rate" }, { k: "batIdx", l: "Bat index", f: 1, g: "Rate", t: "Average × strike rate ÷ 100" },
      { k: "bdryPct", l: "Bdry runs %", f: 1, g: "Style", t: "Share of runs scored in 4s and 6s" }, { k: "bpb", l: "Balls/bdry", f: 1, lower: true, g: "Style", t: "Balls faced per boundary" },
      { k: "six_i", l: "6s/inn", f: 2, g: "Style" }, { k: "r30", l: "30+ %", f: 1, g: "Consistency", t: "Scores of 30 or more ÷ innings" }, { k: "r50", l: "50+ %", f: 1, g: "Consistency" },
      { k: "duckPct", l: "Duck %", f: 1, lower: true, g: "Consistency" }, { k: "noPct", l: "Not out %", f: 1, g: "Consistency" }, { k: "win", l: "Win %", f: 1, g: "Results", t: "Won ÷ (won + lost)" },
    ] },
  { key: "bowl", name: "Bowling", min: "overs", minLbl: "Min overs", minDef: 30, x: { k: "economy", l: "Economy" }, y: { k: "bowl_sr", l: "Balls per wicket" }, hint: "Bottom left is cheap and takes wickets often. Lower is better on both.", sort: "bowlIdx",
    cols: [
      { k: "overs", l: "Overs", f: 1, g: "Volume" }, { k: "wickets", l: "Wkts", f: 0, g: "Volume" }, { k: "wpi", l: "Wkts/inn", f: 2, g: "Volume" },
      { k: "economy", l: "Econ", f: 2, lower: true, g: "Rate" }, { k: "bowl_avg", l: "Avg", f: 2, lower: true, g: "Rate" }, { k: "bowl_sr", l: "SR", f: 1, lower: true, g: "Rate" },
      { k: "bowlIdx", l: "Bowl index", f: 0, lower: true, g: "Rate", t: "Average × economy" }, { k: "dotPct", l: "Dot %", f: 1, g: "Control" },
      { k: "bcPct", l: "Bdry conc %", f: 1, lower: true, g: "Control", t: "4s + 6s conceded ÷ balls bowled" }, { k: "bpbc", l: "Balls/bdry", f: 1, g: "Control", t: "Balls bowled per boundary conceded" },
      { k: "bcRunsPct", l: "Runs in bdry %", f: 1, lower: true, g: "Control", t: "Share of runs conceded in 4s and 6s" }, { k: "xpo", l: "Extras/over", f: 2, lower: true, g: "Control" },
      { k: "haul", l: "3W+ %", f: 1, g: "Results" }, { k: "win", l: "Win %", f: 1, g: "Results" },
    ] },
  { key: "ar", name: "All-round", min: "matches", minLbl: "Min matches", minDef: 30, x: { k: "batPart", l: "Runs per match" }, y: { k: "bowlPart", l: "Wicket points per match" }, hint: "Top right contributes with bat and ball every game.", sort: "ppm",
    cols: [
      { k: "matches", l: "Mat", f: 0, g: "Volume" }, { k: "runs", l: "Runs", f: 0, g: "Volume" }, { k: "wickets", l: "Wkts", f: 0, g: "Volume" },
      { k: "batIdx", l: "Bat index", f: 1, g: "Both" }, { k: "bowlIdx", l: "Bowl index", f: 0, lower: true, g: "Both" },
      { k: "batPart", l: "Runs/mat", f: 1, g: "Per match" }, { k: "bowlPart", l: "Wkt pts/mat", f: 1, g: "Per match", t: "20 points a wicket ÷ matches" },
      { k: "fdm", l: "Fld/mat", f: 2, g: "Per match" }, { k: "ppm", l: "Points/mat", f: 1, g: "Per match", t: "Runs + 20 a wicket + 10 a fielding dismissal, ÷ matches" }, { k: "win", l: "Win %", f: 1, g: "Results" },
    ] },
  { key: "fld", name: "Fielding", min: "matches", minLbl: "Min matches", minDef: 30, x: { k: "cpm", l: "Catches per match" }, y: { k: "wkm", l: "Keeping dismissals per match" }, hint: "Keepers rise up the chart; safe hands move right.", sort: "fdm",
    cols: [
      { k: "matches", l: "Mat", f: 0, g: "Volume" }, { k: "catches", l: "Catches", f: 0, g: "Fielding" }, { k: "cpm", l: "Ct/mat", f: 2, g: "Fielding" },
      { k: "ro", l: "Run outs", f: 0, g: "Fielding", t: "Direct + assisted" }, { k: "fdm", l: "Fld/mat", f: 2, g: "Fielding" },
      { k: "caught_behind", l: "Ct behind", f: 0, g: "Keeping" }, { k: "stumpings", l: "Stumpings", f: 0, g: "Keeping" }, { k: "wkm", l: "WK dis/mat", f: 2, g: "Keeping" },
      { k: "captain_matches", l: "Capt mat", f: 0, g: "Leadership" }, { k: "captain_win_pct", l: "Capt win %", f: 1, g: "Leadership" }, { k: "win", l: "Win %", f: 1, g: "Results" },
    ] },
];
const STAGES = ["All", "In the pool", "Being vetted", "Payment pending"];
const ROLES = ["All", "Batter", "Bowler", "All-rounder", "Keeper"];
const BANDS = ["Any age", "Under 35", "35–39", "40+"];
const fmt = (v: number | null | undefined, f: number) => (v == null || !Number.isFinite(v) ? "–" : v.toFixed(f));

function pctFn(list: Row[], k: string, lower?: boolean) {
  const vals = list.map((p) => (k === "_fit" ? (p as Row & { _fit?: number })._fit ?? null : p.d[k])).filter((v): v is number => v != null && Number.isFinite(v)).sort((a, b) => a - b);
  return (v: number | null | undefined) => {
    if (v == null || !Number.isFinite(v) || !vals.length) return null;
    let lo = 0, hi = vals.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (vals[mid] < v) lo = mid + 1; else hi = mid; }
    let r = lo;
    while (r < vals.length && vals[r] === v) r++;
    const q = (lo + r) / 2 / vals.length;
    return lower ? 1 - q : q;
  };
}

export default function PoolAnalytics({ profileId, team }: { profileId: string; team: string }) {
  const { pool } = usePool();
  const [view, setView] = useState("bat");
  const [q, setQ] = useState("");
  const [stage, setStage] = useState("All");
  const [role, setRole] = useState("All");
  const [band, setBand] = useState("Any age");
  const [mins, setMins] = useState<Record<string, number>>({});
  const [sort, setSort] = useState<{ k: string; dir: number }>({ k: "batIdx", dir: -1 });
  const [pins, setPins] = useState<string[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number; t: string } | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  // ---- the squad: same storage and server sync as the old Plan builder ----
  const storeKey = keyOf(profileId, team);
  const api = `/spartansscout/api/owner-xii?team=${encodeURIComponent(team)}`;
  const [slots, setSlots] = useState<(string | null)[]>(empty);
  const [sync, setSync] = useState<"idle" | "saving" | "saved" | "offline">("idle");
  const lastEdit = useRef(0);
  const push = async (next: (string | null)[]) => {
    setSync("saving");
    const r = await fetch(api, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ team, slots: next }) }).catch(() => null);
    setSync(r?.ok ? "saved" : "offline");
  };
  useEffect(() => {
    let alive = true;
    const local = () => setSlots(readSlots(storeKey));
    const pull = async () => {
      const startedAt = Date.now();
      const r = await fetch(api, { cache: "no-store" }).catch(() => null);
      const j = r?.ok ? ((await r.json().catch(() => null)) as { slots: (string | null)[] | null } | null) : null;
      if (!alive || !j || lastEdit.current > startedAt) return;
      if (j.slots && j.slots.length >= XII) {
        const got = pad(j.slots);
        setSlots(got);
        try { localStorage.setItem(storeKey, JSON.stringify(got)); } catch { /* fine */ }
        setSync("saved");
      } else {
        const mine = readSlots(storeKey);
        if (mine.some(Boolean)) void push(mine);
      }
    };
    local();
    void pull();
    const onShow = () => document.visibilityState === "visible" && void pull();
    document.addEventListener("visibilitychange", onShow);
    const id = setInterval(() => { if (document.visibilityState === "visible") void pull(); }, 60000);
    return () => { alive = false; document.removeEventListener("visibilitychange", onShow); clearInterval(id); };
  }, [storeKey, api]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => (pool ?? []).filter((p) => p.status !== "rejected").map(derive), [pool]);
  const byId = useMemo(() => new Map(rows.map((p) => [p.id, p])), [rows]);
  // Players this team has bought in the auction hall (laptop): they sit in the squad like owners, placed by role.
  // From usePool's live hall overlay (p.sold, matched on the registration; 18 Dec 2026 — was a second poll matched by name).
  const mineSold = (p: Row) => !!p.sold && norm(p.sold.team) === norm(team);
  const boughtPrice = (p: Row) => (mineSold(p) ? p.sold!.price : undefined);
  const owners = useMemo(() => rows.filter((p) => norm(p.owner ?? p.retained) === norm(team) || mineSold(p)), [rows, team]); // eslint-disable-line react-hooks/exhaustive-deps
  const isOwner = (id: string | null) => !!id && owners.some((o) => o.id === id);

  // Owners always sit in the squad (Nikhil, 3 Dec 2026): a batting owner opens (top order first), a bowling owner
  // takes the top bowler's slot (No. 10 first), a keeper No. 6. Owners are
  // re-placed every time, so the rule holds even for squads saved earlier; anyone displaced moves to a free slot.
  const placed = useMemo(() => {
    const ownerIds = new Set(owners.map((o) => o.id));
    const next = slots.map((id) => (id && !ownerIds.has(id) && (byId.has(id) || !pool) ? id : null));
    const displaced: string[] = [];
    // Any owner who bats opens — batters AND all-rounders (Nikhil, 4 Dec 2026: "if an owner is a batter irrespective
    // of all-rounder, place him in top order"). Bowlers take the bowling slots, keepers No. 6.
    const want = (o: Row) => (o.roleN === "Bowler" ? [9, 10, 11] : o.roleN === "Keeper" ? [5] : [0, 1, 2, 3, 4]);
    for (const o of owners) {
      const order = [...want(o), ...[...Array(XII).keys()]];
      let at = order.find((i) => !next[i] || !ownerIds.has(next[i]!)) ?? -1;
      if (at < 0) at = next.findIndex((id) => !id);
      if (at < 0) continue;
      if (next[at] && !ownerIds.has(next[at]!)) displaced.push(next[at]!);
      next[at] = o.id;
    }
    for (const id of displaced) { const free = next.findIndex((x) => !x); if (free >= 0) next[free] = id; }
    return next;
  }, [slots, owners, byId, pool]);

  const save = (next: (string | null)[]) => {
    // eslint-disable-next-line react-hooks/purity -- runs only from click handlers, never during render
    lastEdit.current = Date.now();
    setSlots(next);
    try { localStorage.setItem(storeKey, JSON.stringify(next)); } catch { /* server keeps it */ }
    void push(next);
  };
  const addToSquad = (id: string) => {
    const next = [...placed];
    const at = next.indexOf(id);
    if (at >= 0) { if (!isOwner(id)) { next[at] = null; save(next); } return; }
    const p = byId.get(id)!;
    let i = sel != null && !isOwner(next[sel]) ? sel : -1;
    if (i < 0) { let bs = 0; next.forEach((m, j) => { if (m || j >= XII) return; const f = fit(p, SLOTS[j].kind); if (f > bs) { bs = f; i = j; } }); }
    if (i < 0) i = next.findIndex((m) => !m);
    if (i < 0) return;
    next[i] = id;
    save(next);
    const nx = [...Array(SLOTS.length).keys()].find((j) => j > i && !next[j]) ?? next.findIndex((m) => !m);
    setSel(nx >= 0 ? nx : null);
    if (nx >= 0) setSort({ k: "_fit", dir: -1 });
  };
  const pickSlot = (i: number) => {
    if (sel === i) { setSel(null); return; }
    setSel(i);
    setSort({ k: "_fit", dir: -1 });
    if (window.matchMedia("(max-width: 900px)").matches) setTimeout(() => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };
  const togglePin = (id: string) => setPins((ps) => (ps.includes(id) ? ps.filter((x) => x !== id) : [...ps, id].slice(-4)));

  // ---- filtering and ranking ----
  const v0 = VIEWS.find((x) => x.key === view)!;
  const min = mins[view] ?? v0.minDef;
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows
      .filter((p) => !((p.owner ?? p.retained) && norm(p.owner ?? p.retained) !== norm(team))) // other franchises' owners and retained players aren't available
      .filter((p) => !p.sold || norm(p.sold.team) === norm(team)) // nor players another franchise has bought tonight
      .filter((p) => stage === "All" || STAGE[p.status] === stage)
      .filter((p) => role === "All" || p.roleN === role)
      .filter((p) => band === "Any age" || p.ageBand === band)
      .filter((p) => !needle || p.name.toLowerCase().includes(needle))
      .filter((p) => sel != null || (p.d[v0.min] ?? 0) >= min)
      .map((p) => (sel != null ? { ...p, _fit: fit(p, SLOTS[sel].kind) || null } : p)) as (Row & { _fit?: number | null })[];
  }, [rows, team, stage, role, band, q, sel, v0.min, min]);
  const fitCol: Col | null = sel != null ? { k: "_fit", l: "Fit", f: 1, g: "Slot", t: "How well he suits the selected slot" } : null;
  const cols = useMemo(() => (sel != null ? [{ k: "_fit", l: "Fit", f: 1, g: "Slot", t: "How well he suits the selected slot" } as Col, ...v0.cols] : v0.cols), [sel, v0]);
  const val = (p: Row & { _fit?: number | null }, k: string) => (k === "_fit" ? p._fit ?? null : p.d[k]);
  const sk = !fitCol && sort.k === "_fit" ? v0.sort : sort.k;
  const sdir = !fitCol && sort.k === "_fit" ? (v0.cols.find((c) => c.k === v0.sort)?.lower ? 1 : -1) : sort.dir;
  const sorted = useMemo(() => [...list].sort((a, b) => {
    if (sk === "name") return a.name.localeCompare(b.name) * sdir;
    const x = val(a, sk), y = val(b, sk);
    if (x == null && y == null) return a.name.localeCompare(b.name);
    if (x == null) return 1;
    if (y == null) return -1;
    return (x - y) * sdir || a.name.localeCompare(b.name);
  }), [list, sk, sdir]);
  const PF = useMemo(() => Object.fromEntries(cols.map((c) => [c.k, pctFn(list, c.k, c.lower)])), [list, cols]);
  // "Show more" resets whenever the filters change.
  const sig = [view, stage, role, band, q, sel].join("|");
  const [more, setMore] = useState({ sig, n: 60 });
  const shown = more.sig === sig ? more.n : 60;
  const setShown = (f: (x: number) => number) => setMore({ sig, n: f(shown) });

  const xbtn = (p: Row, color?: string) => {
    const on = placed.includes(p.id), own = on && isOwner(p.id);
    const lbl = own ? (boughtPrice(p) != null ? "Bought" : "Owner") : on ? "✓ In squad" : sel != null ? `+ ${SLOTS[sel].label.split(" ·")[0]}` : "+ Add";
    return (
      <button type="button" className={`${s.add} ${on ? s.on : ""} ${own ? s.own : ""}`} style={color && !on ? { background: color } : undefined} disabled={own}
        aria-label={on ? `Remove ${p.name} from the squad` : `Add ${p.name} to the squad`} onClick={(e) => { e.stopPropagation(); addToSquad(p.id); }}>
        {lbl}
      </button>
    );
  };

  if (!pool) return <p className={s.note}>Loading the pool…</p>;

  const xi = placed.slice(0, XII).map((id) => (id ? byId.get(id) : undefined)).filter(Boolean) as Row[];
  const all = placed.map((id) => (id ? byId.get(id) : undefined)).filter(Boolean) as Row[];
  const cnt = (f: (p: Row) => boolean) => xi.filter(f).length;
  const u35 = cnt((p) => p.ageBand === "Under 35"), mid = cnt((p) => p.ageBand === "35–39"), noDob = cnt((p) => !p.ageBand);
  const sqLeg = all.filter((p) => p.cat === "Legend").length;
  const legends = placed.slice(0, XII).map((id, i) => ({ p: id ? byId.get(id) : undefined, i })).filter((x) => x.p?.cat === "Legend");
  const rules: [boolean | null, string][] = [
    [null, "Squad of 18"],
    [all.length === SLOTS.length, `Squad: ${all.length} of 18, a squad of 18 is mandatory`],
    [sqLeg === 2, `Legends in the squad: ${sqLeg} of 2 (two are mandatory)`],
    [all.filter((p) => p.cat === "A").length <= 6, `Category A in the squad: ${all.filter((p) => p.cat === "A").length} of max 6`],
    [null, "Playing XII (slots 1–12)"],
    [u35 <= 1, `Under 35: ${u35} of max 1`],
    [mid <= 4, `Aged 35–39: ${mid} of max 4`],
    [legends.length >= 1, `Legend in the XII: ${legends.length} (at least 1 is mandatory; 25-run penalty if none)`],
    ...(legends.length ? [[legends.every((x) => x.i <= 3), "A Legend must bat in the top 4"] as [boolean, string]] : []),
    [cnt((p) => p.cat === "A") <= 5, `Category A in the XII: ${cnt((p) => p.cat === "A")} of max 5, whatever their age`],
  ];
  const pinned = pins.map((id) => byId.get(id)).filter(Boolean) as Row[];

  return (
    <div className={s.root}>
      {/* 1. The squad */}
      <section className={s.panel} aria-label="Your squad">
        <div className={s.head}>
          <h2 className={s.h2}>Your squad · XII + bench</h2>
          <span className={s.note}>{sync === "saving" ? "Saving…" : sync === "saved" ? "Saved on all your devices" : sync === "offline" ? "Saved on this device; will sync when online" : ""}</span>
        </div>
        <ol className={s.steps}>
          <li>Your owners are already in: batting owners (all-rounders too) at the top of the order, bowling owners as your first bowler.</li>
          <li>Tap an empty slot. The table ranks the whole pool for that role (the <b>Fit</b> column).</li>
          <li>Press <b>+ Add</b> on a player. He goes into that slot and the next empty slot opens.</li>
          <li>Repeat until all 12 and the 6 bench are filled and the rules check is green. × takes a player out.</li>
        </ol>
        <div className={s.chips}>
          {[[`XII ${xi.length}/12`, xi.length === 12], [`Squad ${all.length}/18`, all.length === 18], [`Under 35 in XII ${u35}`], [`35–39 in XII ${mid}`], [`40+ in XII ${cnt((p) => p.ageBand === "40+")}`],
            [`XII career runs ${xi.reduce((a, p) => a + (p.d.runs ?? 0), 0).toLocaleString("en-IN")}`], [`XII career wkts ${xi.reduce((a, p) => a + (p.d.wickets ?? 0), 0).toLocaleString("en-IN")}`]].map(([t, f]) => (
            <span key={t as string} className={f ? s.full : ""}>{t}</span>
          ))}
        </div>
        <div className={s.plan}>
          <div>
            {GROUPS.map(([g, title, col]) => (
              <div key={g}>
                <p className={s.grpT} style={{ ["--c" as string]: col }}><i />{title}</p>
                <ol className={s.slots}>
                  {SLOTS.map((sl, i) => {
                    if (sl.group !== g) return null;
                    const p = placed[i] ? byId.get(placed[i]!) : undefined, own = !!p && isOwner(p.id);
                    return (
                      <li key={i} className={`${s.slot} ${p ? s.filled : ""} ${own ? s.locked : ""} ${sel === i ? s.sel : ""}`} tabIndex={0} onClick={() => pickSlot(i)}
                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickSlot(i); } }}>
                        <b>{i < XII ? i + 1 : "B"}</b>
                        <span className={s.who}>
                          <span className={s.lab}>{sl.label}</span>
                          {p ? (<>{p.name}<small>{own ? (boughtPrice(p) != null ? `Bought ${boughtPrice(p)!.toLocaleString("en-IN")} pts · ` : "Owner · ") : ""}{p.roleN}{p.ageBand ? ` · ${p.ageBand}` : ""} · avg {fmt(p.d.bat_avg, 1)} · SR {fmt(p.d.bat_sr, 0)}{p.d.wickets ? ` · ${p.d.wickets} wkts` : ""}</small></>) : <span className={s.fill}>+ Tap to fill</span>}
                        </span>
                        {p && !own ? <button type="button" aria-label={`Remove ${p.name}`} onClick={(e) => { e.stopPropagation(); addToSquad(p.id); }}>×</button> : <span />}
                      </li>
                    );
                  })}
                </ol>
              </div>
            ))}
          </div>
          <div>
            <p className={s.grpT}>Rules check · SLL-2 rules</p>
            <ul className={s.rules}>
              {rules.map(([ok, t]) => ok === null ? <li key={t} className={s.rh}>{t}</li> : (
                <li key={t} className={ok ? "" : s.bad}><span className={ok ? s.ok : s.no}>{ok ? "✓" : "!"}</span><span>{t}</span></li>
              ))}
              {noDob > 0 && <li><span /><span>{noDob} in your XII without a date of birth on file, not counted in the age limits.</span></li>}
            </ul>
          </div>
        </div>
      </section>

      {/* 2. Filters */}
      <div className={s.bar} role="group" aria-label="Filters">
        <div className={s.tabs}>{VIEWS.map((x) => <button key={x.key} type="button" aria-pressed={view === x.key} onClick={() => { setView(x.key); if (sel == null) setSort({ k: x.sort, dir: x.cols.find((c) => c.k === x.sort)?.lower ? 1 : -1 }); }}>{x.name}</button>)}</div>
        <input type="search" className={s.search} placeholder="Find a player" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find a player" />
        {/* The pool is final: no registration stages left to filter by (17 Dec 2026). */}
        {!POOL_LOCKED && <select className={s.select} value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Pool stage">{STAGES.map((x) => <option key={x}>{x}</option>)}</select>}
        <select className={s.select} value={role} onChange={(e) => setRole(e.target.value)} aria-label="Role">{ROLES.map((x) => <option key={x} value={x}>{x === "All" ? "All roles" : x}</option>)}</select>
        <select className={s.select} value={band} onChange={(e) => setBand(e.target.value)} aria-label="Age">{BANDS.map((x) => <option key={x}>{x}</option>)}</select>
        <label className={s.minf}>{v0.minLbl} <input type="number" min={0} step={5} value={min} onChange={(e) => setMins((m) => ({ ...m, [view]: Math.max(0, +e.target.value || 0) }))} /></label>
      </div>

      {/* 3. Chart + compare */}
      <div className={s.grid2}>
        <section className={s.panel}>
          <h2 className={s.h2}>{v0.y.l} vs {v0.x.l}</h2>
          <p className={s.note}>{v0.hint} Tap a dot to compare.</p>
          <Scatter list={list} v={v0} pins={pins} onPick={togglePin} onTip={setTip} />
        </section>
        <section className={s.panel}>
          <h2 className={s.h2}>Compare</h2>
          <p className={s.note}>Percentile in the filtered pool for this view. Further right is better.</p>
          {!pinned.length ? <p className={s.note}>Tap up to four players in the table or chart to compare them here.</p> : (
            <div className={s.cmp}>
              <div className={s.pins}>
                {pinned.map((p, i) => (
                  <span key={p.id} className={s.pin} style={{ background: PIN[i] }}>{p.name}
                    <button type="button" aria-label={`Stop comparing ${p.name}`} onClick={() => togglePin(p.id)}>×</button>
                  </span>
                ))}
              </div>
              <div className={s.pins}>{pinned.map((p, i) => <span key={p.id} className={s.pinAdd}>{xbtn(p, PIN[i])}<small>{p.name.split(" ")[0]}</small></span>)}</div>
              {cols.filter((c) => !["innings", "runs", "matches", "overs", "wickets", "catches", "caught_behind", "stumpings", "captain_matches"].includes(c.k)).map((c) => (
                <div key={c.k} className={s.cmpRow}>
                  <span>{c.l}</span>
                  <div>{pinned.map((p, i) => { const qv = PF[c.k]?.(val(p as Row & { _fit?: number | null }, c.k)); return (
                    <div key={p.id} className={s.cmpBar}><i style={{ ["--w" as string]: `${qv == null ? 0 : Math.round(qv * 100)}%`, ["--c" as string]: PIN[i] }} /><span>{fmt(val(p as Row & { _fit?: number | null }, c.k), c.f)}</span></div>
                  ); })}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 4. The table */}
      <div ref={tableRef} className={s.tableWrap}>
        {sel != null && (
          <div className={s.selbar}>
            <span>Ranking the pool for <b>{SLOTS[sel].label}</b>. Press <b>+ Add</b> to place a player there.</span>
            <button type="button" onClick={() => setSel(null)}>Show everyone</button>
          </div>
        )}
        <p className={s.note}>{list.length} players. Blue shading is better than most of the filtered pool, red is worse. Tap a column to sort, a row to compare.</p>
        <div className={s.tablebox}>
          <table className={s.tbl}>
            <thead>
              <tr>
                <th className={s.name} onClick={() => setSort({ k: "name", dir: sort.k === "name" ? -sort.dir : 1 })}>Player</th>
                {cols.map((c) => (
                  <th key={c.k} title={`${c.t ?? c.l}${c.lower ? " · lower is better" : ""}`} className={sk === c.k ? s.sorted : ""}
                    onClick={() => setSort((x) => (x.k === c.k ? { k: c.k, dir: -x.dir } : { k: c.k, dir: c.lower ? 1 : -1 }))}>
                    {c.l}{sk === c.k ? (sdir < 0 ? " ▼" : " ▲") : ""}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.slice(0, shown).map((p) => (
                <tr key={p.id} className={pins.includes(p.id) ? s.pinned : ""} onClick={() => togglePin(p.id)}>
                  <td className={s.name}>
                    <span className={s.nameRow}>{xbtn(p)}<span className={s.nm}>{p.name}{p.owner && <em className={s.tagOwn}>Owner</em>}{p.retained && <em className={s.tagOwn}>Retained</em>}{ownerClipsUrl(p.name, "plan") && <a className={s.lib} href={ownerClipsUrl(p.name, "plan")!} target="_blank" rel="noopener noreferrer" title="His clips in the ball library" onClick={(e) => e.stopPropagation()}>▶ Clips</a>}{p.status === "unpaid" && <em className={s.tagUnpaid}>Unpaid</em>}</span></span>
                    <small>{p.roleN}{p.ageBand ? ` · ${p.ageBand}` : ""}{p.lastTeam ? ` · S1 ${p.lastTeam}` : ""}</small>
                  </td>
                  {cols.map((c) => {
                    const x = val(p, c.k), qv = PF[c.k]?.(x);
                    if (x == null || !Number.isFinite(x)) return <td key={c.k} className={s.na}>–</td>;
                    const a = qv == null ? 0 : Math.abs(qv - 0.5) * 2 * 0.3;
                    return <td key={c.k} style={{ background: qv != null && qv >= 0.5 ? `rgba(31,74,154,${a.toFixed(3)})` : `rgba(188,36,35,${a.toFixed(3)})` }}>{fmt(x, c.f)}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {sorted.length > shown && <button type="button" className={s.more} onClick={() => setShown((x) => x + 60)}>Show {Math.min(60, sorted.length - shown)} more of {sorted.length - shown}</button>}
        <details className={s.gloss}>
          <summary>How each number is worked out</summary>
          <ul>{v0.cols.filter((c) => c.t).map((c) => <li key={c.k}><b>{c.l}</b> {c.t}{c.lower ? " (lower is better)" : ""}</li>)}
            <li><b>Fit</b> Batting slots: runs a match × strike rate (finishers weigh strike rate twice). Bowling slots: wickets a match × 25 × 9 ÷ economy. Keepers add dismissals. Needs 20+ matches.</li></ul>
          <p className={s.note}>Source: each player&apos;s CricHeroes career, entered by the league team. 4s and 6s conceded are recorded from 2 Dec onwards; older entries show a dash until re-checked.</p>
        </details>
      </div>
      {sel != null && (
        <div className={s.mobileBar}>
          <span>Filling <b>{SLOTS[sel].label}</b> · squad {all.length}/18</span>
          <button type="button" onClick={() => document.querySelector(`.${s.plan}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}>See squad</button>
          <button type="button" onClick={() => setSel(null)}>Done</button>
        </div>
      )}
      {tip && <div className={s.tip} style={{ left: tip.x, top: tip.y }}>{tip.t}</div>}
    </div>
  );
}

function Scatter({ list, v, pins, onPick, onTip }: { list: Row[]; v: View; pins: string[]; onPick: (id: string) => void; onTip: (t: { x: number; y: number; t: string } | null) => void }) {
  const W = 640, H = 380, m = { l: 52, r: 16, t: 14, b: 44 };
  const pts = list.filter((p) => p.d[v.x.k] != null && p.d[v.y.k] != null && Number.isFinite(p.d[v.x.k]!) && Number.isFinite(p.d[v.y.k]!));
  if (!pts.length) return <p className={s.note}>No players match these filters.</p>;
  const qt = (arr: number[], p: number) => { const z = [...arr].sort((a, b) => a - b); return z[Math.min(z.length - 1, Math.floor(p * (z.length - 1)))]; };
  const xs = pts.map((p) => p.d[v.x.k]!), ys = pts.map((p) => p.d[v.y.k]!);
  const nice = (lo: number, hi: number) => { const span = hi - lo || 1, step = Math.pow(10, Math.floor(Math.log10(span / 5))); const st = [1, 2, 2.5, 5, 10].map((x) => x * step).find((x) => span / x <= 6)!; return { lo: Math.floor(lo / st) * st, hi: Math.ceil(hi / st) * st, st }; };
  const X = nice(qt(xs, 0.01), qt(xs, 0.99)), Y = nice(qt(ys, 0.01), qt(ys, 0.99));
  const sx = (x: number) => m.l + ((Math.min(Math.max(x, X.lo), X.hi) - X.lo) / (X.hi - X.lo)) * (W - m.l - m.r);
  const sy = (y: number) => H - m.b - ((Math.min(Math.max(y, Y.lo), Y.hi) - Y.lo) / (Y.hi - Y.lo)) * (H - m.t - m.b);
  const dec = (st: number) => (st < 1 ? (st < 0.1 ? 2 : 1) : 0);
  const tx: number[] = [], ty: number[] = [];
  for (let t = X.lo; t <= X.hi + 1e-9; t += X.st) tx.push(t);
  for (let t = Y.lo; t <= Y.hi + 1e-9; t += Y.st) ty.push(t);
  const mx = qt(xs, 0.5), my = qt(ys, 0.5);
  const order = [...pts].sort((a, b) => Number(pins.includes(a.id)) - Number(pins.includes(b.id)));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" className={s.chart} role="img" aria-label={`${v.y.l} against ${v.x.l}`}>
      {tx.map((t) => <g key={`x${t}`}><line x1={sx(t)} x2={sx(t)} y1={m.t} y2={H - m.b} stroke="var(--line)" /><text x={sx(t)} y={H - m.b + 16} textAnchor="middle">{t.toFixed(dec(X.st))}</text></g>)}
      {ty.map((t) => <g key={`y${t}`}><line x1={m.l} x2={W - m.r} y1={sy(t)} y2={sy(t)} stroke="var(--line)" /><text x={m.l - 6} y={sy(t) + 4} textAnchor="end">{t.toFixed(dec(Y.st))}</text></g>)}
      <line x1={sx(mx)} x2={sx(mx)} y1={m.t} y2={H - m.b} stroke="var(--muted)" strokeDasharray="4 4" />
      <line x1={m.l} x2={W - m.r} y1={sy(my)} y2={sy(my)} stroke="var(--muted)" strokeDasharray="4 4" />
      <text x={(m.l + W - m.r) / 2} y={H - 6} textAnchor="middle" className={s.axis}>{v.x.l}</text>
      <text transform={`translate(14 ${(m.t + H - m.b) / 2}) rotate(-90)`} textAnchor="middle" className={s.axis}>{v.y.l}</text>
      {order.map((p) => {
        const i = pins.indexOf(p.id), x = sx(p.d[v.x.k]!), y = sy(p.d[v.y.k]!);
        return (
          <g key={p.id} onClick={() => onPick(p.id)} style={{ cursor: "pointer" }}
            onMouseEnter={(e) => onTip({ x: e.clientX + 12, y: e.clientY + 12, t: `${p.name} · ${v.x.l} ${fmt(p.d[v.x.k], 2)} · ${v.y.l} ${fmt(p.d[v.y.k], 1)}` })}
            onMouseMove={(e) => onTip({ x: e.clientX + 12, y: e.clientY + 12, t: `${p.name} · ${v.x.l} ${fmt(p.d[v.x.k], 2)} · ${v.y.l} ${fmt(p.d[v.y.k], 1)}` })}
            onMouseLeave={() => onTip(null)}>
            {i >= 0 ? (<><circle cx={x} cy={y} r={7} fill={PIN[i]} stroke="var(--surface)" strokeWidth={2} /><text x={x + 10} y={y + 4} className={s.axis}>{p.name.split(" ")[0]}</text></>)
              : <circle cx={x} cy={y} r={4.5} fill="#1f4a9a" fillOpacity={0.4} stroke="#1f4a9a" strokeOpacity={0.8} />}
          </g>
        );
      })}
    </svg>
  );
}
