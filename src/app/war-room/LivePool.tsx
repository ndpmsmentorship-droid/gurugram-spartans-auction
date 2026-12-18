"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { clipsUrl, ownerClipsUrl } from "@/lib/scout/clips";
import { PlayerPhoto } from "@/app/register/PlayerCard";
import type { PoolEntry, PoolStatus } from "@/lib/auction/owner-pool";
import { MarkRow, MarkerKey, CricHeroesLink } from "./Markers";
import AgeChart, { emptyAgeCounts } from "@/components/AgeChart";
import { POOL_LOCKED, POOL_LOCKED_ON, recsClosed } from "@/lib/auction/recommend-rules";
import { getHall, onHallChange, type HallView } from "@/lib/hall-client";

// Season 2 registrations as they come in, with the league's call on each:
// new, one check done, in the pool, or rejected. Refreshes every 30 s.
// The league's own four stages (same as its admin), so owners see exactly where each player stands.
type Tab = PoolStatus | "all" | "recommend" | "auction" | "teams" | "sold";
const withTeam = (p: PoolEntry) => !!(p.owner || p.retained);
// One colour per stage, used on the filter bar and on every card (Nikhil, 25 Nov 2026: a calmer, clearer look).
const STAGE: Record<Tab, { label: string; colour: string; hint: string }> = {
  all: { label: "All", colour: "#0b1630", hint: POOL_LOCKED ? "Everyone in the auction, plus owners and retained players." : "Every Season 2 registration, newest first." },
  auction: { label: "In the auction", colour: "#2e7d50", hint: "Players you can bid for on Saturday, 19 December." },
  sold: { label: "Sold", colour: "#c9251d", hint: "Bought in the auction. Updates live from the hall, every few seconds." },
  teams: { label: "With teams", colour: "#b7791f", hint: "Franchise owners and retained players. They are already with their teams and do not go to auction." },
  pool: { label: "In the pool", colour: "#2e7d50", hint: "Fee verified and corporate profiling passed — in the auction pool." },
  fee_pending: { label: "Fee pending", colour: "#b7791f", hint: "Profiling passed; the league is verifying the fee." },
  profiling_pending: { label: "Profiling pending", colour: "#2563eb", hint: "Fee verified; corporate profiling still to do." },
  new: { label: "New", colour: "#64748b", hint: "Just registered — fee and profiling both still to check." },
  recommend: { label: "Needs recommendation", colour: "#7c3aed", hint: POOL_LOCKED ? "Was not recommended before the pool was locked, so he is not in the auction." : "The league needs a franchise owner's recommendation before he can join the pool." },
  unpaid: { label: "Payment pending", colour: "#bc2423", hint: "Filled the form but hasn't paid the registration fee yet." },
  rejected: { label: "Rejected", colour: "#94a3b8", hint: "Not accepted by the league." },
};
// The pool is final (17 Dec 2026): the registration stages are gone, only who is in the auction and who is with a team.
const TABS: Tab[] = POOL_LOCKED ? ["auction", "sold", "teams", "all"] : ["all", "pool", "fee_pending", "profiling_pending", "new", "recommend", "unpaid"];

const Dot = ({ c, dashed }: { c: string; dashed?: boolean }) => (
  <span className="inline-block h-2 w-2 shrink-0 rounded-full" style={dashed ? { border: `1.5px dashed ${c}` } : { background: c }} />
);

// The card's status: a tinted stage pill, then the two checks as ticks.
// Players on film in the CricVideos ball library get a lady-pink tag that opens their clips
// (Nikhil, 2 Dec 2026). Same pool-name → library map as the War Room's library panel.
function LibraryTag({ name }: { name: string }) {
  const href = ownerClipsUrl(name, "pool");
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title="Open his clips in the CricVideos ball library"
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[0.65rem] font-semibold transition-opacity hover:opacity-80"
      style={{ background: "#F4C2C2", color: "#8E2D4F" }}
    >
      <svg viewBox="0 0 24 24" width="10" height="10" aria-hidden="true" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
      Ball Library
    </a>
  );
}

function Stage({ p }: { p: PoolEntry }) {
  if (POOL_LOCKED && p.sold) {
    const st = STAGE.sold;
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[0.72rem] font-semibold" style={{ background: `color-mix(in srgb, ${st.colour} 11%, transparent)`, color: st.colour }}>
        <Dot c={st.colour} />
        Sold · {p.sold.team} · {p.sold.price.toLocaleString("en-IN")} pts
      </span>
    );
  }
  if (POOL_LOCKED) {
    const st = STAGE[withTeam(p) ? "teams" : "auction"];
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[0.72rem] font-semibold" style={{ background: `color-mix(in srgb, ${st.colour} 11%, transparent)`, color: st.colour }}>
        <Dot c={st.colour} />
        {withTeam(p) ? (p.owner ? "Franchise owner" : "Retained") : "In the auction"}
      </span>
    );
  }
  const st = STAGE[p.status];
  const prof = p.status === "pool" || p.status === "fee_pending";
  const fee = p.status === "pool" || p.status === "profiling_pending" || p.feePaid;
  return (
    <span className="flex flex-col items-end gap-1">
      <span
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[0.72rem] font-semibold"
        style={{ background: `color-mix(in srgb, ${st.colour} 11%, transparent)`, color: st.colour }}
      >
        <Dot c={st.colour} dashed={p.status === "unpaid"} />
        {st.label}
      </span>
      {p.status !== "rejected" && p.status !== "unpaid" && (
        <span className="flex gap-2.5 text-[0.65rem] text-muted">
          <Tick ok={prof} l="Profiling" />
          <Tick ok={fee} l="Fee" />
        </span>
      )}
    </span>
  );
}
function Tick({ ok, l }: { ok: boolean; l: string }) {
  return (
    <span className={`inline-flex items-center gap-1 ${ok ? "text-up" : ""}`}>
      <span className={`grid h-3.5 w-3.5 place-items-center rounded-full text-[0.5rem] font-bold ${ok ? "bg-up text-white" : "border border-line2"}`}>{ok ? "✓" : ""}</span>
      {l}
    </span>
  );
}

const fmt = (n: number | null, d = 0) => (n == null ? "–" : n.toLocaleString("en-IN", { maximumFractionDigits: d, minimumFractionDigits: d }));

function StatLine({ s }: { s: NonNullable<PoolEntry["stats"]> }) {
  // Some imported figures are junk ("0", or a spreadsheet date like 46299): treat those as missing.
  const hs = s.hs && s.hs.trim() !== "0" && /^\d{1,3}\*?$/.test(s.hs.trim()) ? s.hs.trim() : "–";
  const cells: [string, string][] = [
    ["Mat", fmt(s.m)],
    ["Runs", fmt(s.runs)],
    ["Avg", fmt(s.avg, 1)],
    ["SR", fmt(s.sr, 1)],
    ["HS", hs],
    ["Wkts", fmt(s.wk)],
    ["Econ", fmt(s.econ, 2)],
    // The Best (bat/bowl) column was removed (Nikhil, 25 Nov 2026).
  ];
  return (
    <div>
      <dl className="grid grid-cols-12 gap-px overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-7">
        {cells.map(([k, v], i) => (
          <div key={k} className={`flex flex-col-reverse px-1.5 py-1 text-center leading-tight ${i < 4 ? "col-span-3" : "col-span-4"} sm:col-span-1 ${i >= 5 ? "bg-[color-mix(in_srgb,var(--up)_4%,var(--surface))]" : "bg-surface"}`}>
            <dt className="text-[0.55rem] uppercase tracking-wide text-muted">{k}</dt>
            <dd className="num text-[0.78rem] font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function usePool() {
  const [pool, setPool] = useState<PoolEntry[] | null>(null);
  const [at, setAt] = useState<string | null>(null);
  const [team, setTeam] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  // Supabase egress (Nikhil, 30 Nov 2026: "Supabase is sending over-usage emails"): every 30 s pull came back with
  // freshly signed photo links, so the browser re-downloaded every visible photo each time, even in a background
  // tab. Now a player's photo link is kept for 50 minutes (links are signed for an hour), so the browser reuses its
  // cached image, and nothing is pulled while the tab is hidden (one pull as soon as it's visible again).
  const photos = useRef(new Map<string, { url: string; at: number }>());
  useEffect(() => {
    let alive = true;
    const pull = async () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      const r = await fetch("/spartansscout/api/owner-pool", { cache: "no-store" }).catch(() => null);
      const j = r?.ok ? await r.json().catch(() => null) : null;
      if (alive && j?.pool) {
        const now = Date.now();
        const keep = photos.current;
        const next = (j.pool as PoolEntry[]).map((p) => {
          if (!p.photo) return p;
          const old = keep.get(p.id);
          if (old && now - old.at < 50 * 60 * 1000) return { ...p, photo: old.url };
          keep.set(p.id, { url: p.photo, at: now });
          return p;
        });
        setPool(next);
        setAt(j.at);
        setTeam(j.team ?? null);
      }
    };
    pull();
    const id = setInterval(() => { if (document.visibilityState === "visible") void pull(); }, 30000); // hidden tabs do not poll: they used up Vercel's CPU limit, 15 Dec 2026
    const onShow = () => { if (document.visibilityState === "visible") pull(); };
    document.addEventListener("visibilitychange", onShow);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [tick]);
  // Auction night (18 Dec 2026): who has been sold, from the hall, every 5 s while the tab is visible. Matched on the
  // registration id (an entry's id is its registration), so a namesake is never marked. A reversed sale drops off.
  const [hall, setHall] = useState<HallView>(null);
  useEffect(() => {
    let alive = true;
    const pull = async () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      const h = await getHall().catch(() => null);
      if (alive) setHall(h);
    };
    void pull();
    const id = setInterval(pull, 5000);
    const offHall = onHallChange(() => void pull()); // the hall changed: fetch now
    return () => {
      alive = false;
      clearInterval(id);
      offHall();
    };
  }, []);
  const withSold = useMemo(() => {
    if (!pool) return pool;
    const by = new Map((hall?.sold ?? []).filter((s) => s.reg).map((s) => [s.reg as string, { team: s.team ?? "", price: s.sold_price }]));
    return pool.map((p) => {
      const sold = by.get(p.id) ?? null;
      return (p.sold ?? null) === sold || (p.sold && sold && p.sold.team === sold.team && p.sold.price === sold.price) ? p : { ...p, sold };
    });
  }, [pool, hall]);
  return { pool: withSold, at, team, setPool, refresh: () => setTick((t) => t + 1) };
}

// An owner's Recommend button for a player whose profiling asked for a franchise owner's recommendation
// (Nikhil, 23 Nov 2026). Saved per team; the league still makes the final call.
function Recommend({ p, team, onDone }: { p: PoolEntry; team: string; onDone: (on: boolean, moved: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const send = async (on: boolean) => {
    if (on && !confirm(`Recommend ${p.name} for SLL-2 on behalf of ${team}?\n\nEach franchise can recommend up to two players. He goes straight into the auction pool.`)) return;
    if (!on && p.viaRec && !confirm(`Withdraw your recommendation for ${p.name}?\n\nHe is in the auction pool because of it, so unless another franchise recommends him he goes back to "Needs recommendation".`)) return;
    setBusy(true);
    setErr(null);
    const r = await fetch("/spartansscout/api/owner-recommend", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: p.id, on }),
    }).catch(() => null);
    const j = r ? await r.json().catch(() => null) : null;
    setBusy(false);
    if (!r?.ok) return setErr(j?.error ?? "Couldn't save. Please try again.");
    onDone(on, on ? !!j?.pool : !!j?.back);
  };
  return p.mine ? (
    <span className="flex items-center gap-1.5">
      <span className="rounded-full bg-[color-mix(in_srgb,var(--up)_12%,transparent)] px-2 py-1 text-[0.688rem] font-semibold text-up">✓ You recommended</span>
      {!POOL_LOCKED && <button type="button" disabled={busy} onClick={() => send(false)} className="text-[0.625rem] text-muted underline">Withdraw</button>}
      {err && <span className="text-[0.625rem] text-red-deep">{err}</span>}
    </span>
  ) : POOL_LOCKED ? (
    <span className="whitespace-nowrap rounded-full border border-line px-2 py-1 text-[0.65rem] text-muted">Pool locked</span>
  ) : recsClosed(team) ? (
    // Closed by the League for this franchise (Nikhil, 9 Dec 2026); the route refuses it too.
    <span className="whitespace-nowrap rounded-full border border-line px-2 py-1 text-[0.65rem] text-muted">Recommendations closed</span>
  ) : !p.feePaid ? (
    // Fee not verified: cannot be recommended (Nikhil, 15 Dec 2026); the route refuses it too.
    <span className="whitespace-nowrap rounded-full border border-line px-2 py-1 text-[0.65rem] text-muted">Fee not verified · can&rsquo;t recommend yet</span>
  ) : (
    <span className="flex flex-col items-end gap-0.5">
      <button type="button" disabled={busy} onClick={() => send(true)} className="rounded-full bg-ink px-3 py-1.5 text-[0.75rem] font-semibold text-white disabled:opacity-50">
        {busy ? "Saving…" : "Recommend"}
      </button>
      {err && <span className="text-[0.625rem] text-red-deep">{err}</span>}
    </span>
  );
}

export default function LivePool() {
  const { pool, at, team, setPool } = usePool();
  const [tab, setTab] = useState<Tab>(POOL_LOCKED ? "auction" : "all");
  const [q, setQ] = useState("");
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: pool?.length ?? 0, recommend: 0, unpaid: 0, new: 0, fee_pending: 0, profiling_pending: 0, pool: 0, rejected: 0, auction: 0, teams: 0, sold: 0 };
    for (const p of pool ?? []) {
      c[p.status] += 1;
      c[withTeam(p) ? "teams" : p.sold ? "sold" : "auction"] += 1;
      if (p.recommend) c.recommend += 1;
    }
    return c;
  }, [pool]);
  // Age chart (Nikhil, 29 Nov 2026): registrations only (not form starts), rejected left out — same count as /admin.
  const ages = useMemo(() => {
    const c = emptyAgeCounts();
    let unknown = 0;
    for (const p of pool ?? []) {
      if (p.status === "rejected" || p.id.startsWith("start:")) continue;
      if (!p.ageBand) { unknown++; continue; }
      c[p.ageBand][p.status === "unpaid" ? "unpaid" : "paid"]++;
    }
    return { c, unknown };
  }, [pool]);
  // Payment pending goes to the very bottom (Nikhil, 27 Nov 2026), then players who haven't given their
  // role (25 Nov 2026); order otherwise unchanged (newest first).
  const noRole = (p: PoolEntry) => (p.status === "unpaid" ? 2 : 0) + (/^role not given/i.test(p.role) ? 1 : 0);
  const matching = (pool ?? [])
    .filter(
      (p) => (tab === "all" || (tab === "auction" ? !withTeam(p) && !p.sold : tab === "sold" ? !!p.sold : tab === "teams" ? withTeam(p) : tab === "recommend" ? p.recommend : p.status === tab)) && (!q.trim() || `${p.name} ${p.employer ?? ""} ${p.role} ${p.tags.join(" ")} ${p.roleTags.map((t) => t.label).join(" ")} ${clipsUrl(p.name) ? "ball library" : ""}`.toLowerCase().includes(q.trim().toLowerCase())),
    )
    .sort((a, b) => Number(noRole(a)) - Number(noRole(b)));
  // Players per page: 10, 20 or 50 (Nikhil, 25 Nov 2026). A new tab, search or page size starts at page 1.
  const [size, setSize] = useState<10 | 20 | 50>(20);
  const pageKey = `${tab}|${q}|${size}`;
  const [pg, setPg] = useState({ key: "", n: 0 });
  const pages = Math.max(1, Math.ceil(matching.length / size));
  const page = pg.key === pageKey ? Math.min(pg.n, pages - 1) : 0;
  const goTo = (n: number) => {
    setPg({ key: pageKey, n });
    document.getElementById("pool-top")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const shown = matching.slice(page * size, page * size + size);
  const pick = (n: 10 | 20 | 50) => setSize(n);
  const pager = matching.length > 0 && (
    <div className="flex flex-wrap items-center justify-between gap-2 text-[0.78rem]">
      <span className="text-muted">
        {page * size + 1}–{Math.min(matching.length, page * size + size)} of {matching.length}
      </span>
      <span className="flex items-center gap-1.5">
        <button type="button" disabled={page === 0} onClick={() => goTo(page - 1)} className="rounded-full border border-line px-3 py-1.5 disabled:opacity-40">
          ← Previous
        </button>
        <span className="px-1 tabular-nums text-muted">
          {page + 1} / {pages}
        </span>
        <button type="button" disabled={page >= pages - 1} onClick={() => goTo(page + 1)} className="rounded-full border border-line px-3 py-1.5 disabled:opacity-40">
          Next →
        </button>
      </span>
    </div>
  );

  return (
    <section id="pool-top" className="mx-auto w-full max-w-[1120px] scroll-mt-32">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="eyebrow">{POOL_LOCKED ? "Final pool" : "Live pool"} · Season 2</p>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase leading-tight">{POOL_LOCKED ? "The player pool is closed" : "Players as they register"}</h2>
          {POOL_LOCKED && <p className="mt-2 max-w-[62ch] text-sm text-muted">This is the final auction pool for Season 2, drafted by the league and shared with franchise owners. It is closed to new players and new recommendations. If the league makes a change before the auction, it shows here.</p>}
        </div>
        {at && <p className="text-[0.75rem] text-muted">Updated {new Date(at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</p>}
      </div>

      <div className="mt-4 flex gap-1 overflow-x-auto rounded-[16px] border border-line bg-surface p-1 shadow-[var(--elev-sm)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((k) => {
          const st = STAGE[k];
          const on = tab === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              aria-pressed={on}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[12px] px-2.5 py-1.5 text-[0.8rem] transition ${on ? "bg-ink text-white" : "text-ink/75 hover:bg-wash"}`}
            >
              {k !== "all" && <Dot c={st.colour} dashed={k === "unpaid"} />}
              {st.label}
              <span className={`rounded-full px-1.5 text-[0.68rem] tabular-nums ${on ? "bg-white/20 text-white" : "bg-wash text-muted"}`}>{counts[k]}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 flex items-center gap-1.5 px-1 text-[0.75rem] text-muted">
        {tab !== "all" && <Dot c={STAGE[tab].colour} dashed={tab === "unpaid"} />}
        {STAGE[tab].hint}
      </p>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search by name, company, role or tag"
        className="mt-3 w-full rounded-full border border-line bg-surface px-4 py-2.5 text-sm outline-none focus:border-red"
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1 text-[0.78rem]">
          <span className="mr-1 text-muted">Show</span>
          {([10, 20, 50] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => pick(n)}
              aria-pressed={size === n}
              className={`rounded-full px-3 py-1 tabular-nums ${size === n ? "bg-ink text-white" : "border border-line text-muted hover:text-ink"}`}
            >
              {n}
            </button>
          ))}
          <span className="ml-1 text-muted">at a time</span>
        </span>
        <span className="flex items-center gap-2">
          {pool && matching.length > 0 && <span className="text-[0.78rem] text-muted">{matching.length} players</span>}
          {/* Excel of the whole pool, every stage (Nikhil, 1 Dec 2026). No phone or email in it. */}
          {pool && pool.length > 0 && (
            <a href="/spartansscout/api/owner-pool/export" className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-[0.78rem] font-medium hover:border-ink" download>
              <span aria-hidden>⬇</span> Download Excel
            </a>
          )}
        </span>
      </div>

      {pool === null ? (
        <p className="mt-6 text-sm text-muted">Loading the pool…</p>
      ) : matching.length === 0 ? (
        <p className="mt-6 rounded-[12px] border border-line p-4 text-sm text-muted">
          {pool.length ? "No players match." : "No registrations yet. Registrations open on Mon 2 Nov 2026; players appear here the moment they sign up."}
        </p>
      ) : (
        <>
        <div className="mt-3">{pager}</div>
        <ul className="mt-2 divide-y divide-line rounded-[12px] border border-line bg-surface">
          {shown.map((p) => (
            <li
              key={p.id}
              className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 px-3 py-2.5 lg:grid-cols-[2.5rem_minmax(0,1.05fr)_minmax(0,1fr)_10.5rem] lg:items-center"
            >
              <PlayerPhoto src={p.photo} name={p.name} className="h-10 w-10 shrink-0 rounded-full" sizes="40px" />
              <div className="min-w-0">
                <p className="truncate text-[0.9rem] font-semibold leading-tight">{p.name}</p>
                <p className="truncate text-[0.72rem] leading-snug text-muted">
                  {[p.role, p.returning ? `Returning${p.lastTeam ? ` · S1 ${p.lastTeam}` : ""}` : "New player"].join(" · ")}
                </p>
                {(p.designation || p.employer) && <p className="truncate text-[0.72rem] leading-snug text-muted">{[p.designation, p.employer].filter(Boolean).join(", ")}</p>}
                <MarkRow p={p} inPool />
              </div>
              <div className="col-span-2 col-start-2 row-start-2 min-w-0 lg:col-span-1 lg:col-start-3 lg:row-start-1">
                {p.stats ? <StatLine s={p.stats} /> : <p className="text-[0.72rem] text-muted">No CricHeroes numbers yet</p>}
              </div>
              <span className="col-start-3 row-start-1 flex flex-col items-end gap-1.5 lg:col-start-4">
                <Stage p={p} />
                <CricHeroesLink href={p.chLink} />
                <LibraryTag name={p.name} />
                {!POOL_LOCKED && p.recommend && (
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[0.65rem] font-semibold" style={{ background: "color-mix(in srgb, #7c3aed 10%, transparent)", color: "#7c3aed" }}>
                    <Dot c="#7c3aed" /> Needs a recommendation
                  </span>
                )}
                {!POOL_LOCKED && team && (p.recommend || (p.viaRec && p.mine)) && (
                  <Recommend
                    p={p}
                    team={team}
                    onDone={(on, moved) =>
                      setPool((xs) =>
                        (xs ?? []).map((x) =>
                          x.id !== p.id
                            ? x
                            : {
                                ...x,
                                mine: on,
                                recBy: on ? [...x.recBy.filter((t) => t !== team), team] : x.recBy.filter((t) => t !== team),
                                // Recommended with the fee verified: into the pool. Withdrawn: back to needing one.
                                ...(moved && on ? { status: "pool" as const, recommend: false, viaRec: true } : {}),
                                ...(moved && !on ? { status: "profiling_pending" as const, recommend: true, viaRec: false } : {}),
                              },
                        ),
                      )
                    }
                  />
                )}
                {!POOL_LOCKED && p.viaRec && !p.recommend && (
                  <span className="text-right text-[0.625rem] leading-snug text-muted">In the pool on a franchise&rsquo;s recommendation</span>
                )}
                {!POOL_LOCKED && p.recommend && p.recBy.length > 0 && (
                  <span className="text-right text-[0.625rem] leading-snug text-muted">
                    {p.recBy.length === 1 ? "1 owner has" : `${p.recBy.length} owners have`} recommended
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-3">{pager}</div>
        </>
      )}
      <p className="mt-3 text-[0.688rem] text-muted">
        The league vets every registration. Contact details stay with the league office.
        {POOL_LOCKED ? ` The auction pool was locked on ${POOL_LOCKED_ON}, and recommendations are closed.` : team ? " Each franchise can recommend up to two players who need it, once their registration fee is verified (a retained player who still needs one counts as one of the two), and may retain him within its five owners and retained players (rule book 2.30); the league makes the final call." : ""}
      </p>
      {pool && <AgeChart counts={ages.c} unknown={ages.unknown} />}
      <MarkerKey />
    </section>
  );
}
