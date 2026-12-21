"use client";

import { useState } from "react";
import { PlayerPhoto } from "@/app/register/PlayerCard";
import type { UnsoldPlayer } from "@/lib/unsold";

// Unsold players (Nikhil, 21 Dec 2026): the auction's unsold list, the League's replacement pool (rule 6.8).
const CATS = { A: "Category A", B: "Category B", L: "Legend" } as const;
const FILTERS = ["All", "Category A", "Category B", "Legend", "Batter", "Bowler", "All-rounder", "Wicket-keeper"] as const;
const fits = (p: UnsoldPlayer, f: string) => f === "All" || CATS[p.cat] === f || p.role === f || (f === "Wicket-keeper" && p.keeper);
const n1 = (v: number | null, d = 0) => (v == null ? "–" : v.toLocaleString("en-IN", { maximumFractionDigits: d, minimumFractionDigits: d }));

export default function UnsoldPlayers({ players }: { players: UnsoldPlayer[] | null }) {
  const [f, setF] = useState<string>("All");
  const [q, setQ] = useState("");
  if (!players) return <p className="mx-auto max-w-[900px] py-16 text-center text-muted">The unsold list isn&rsquo;t available right now. Refresh the page in a minute.</p>;
  const shown = players.filter((p) => fits(p, f) && p.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="mx-auto max-w-[1100px]">
      <h1 className="text-[1.8rem] leading-none sm:text-[2.6rem]">Unsold players</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">{players.length} players in the auction of 19 December did not join a squad. They form the League&rsquo;s replacement pool: any signing goes through the League.</p>
      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        {FILTERS.map((x) => {
          const n = players.filter((p) => fits(p, x)).length;
          return n ? (
            <button key={x} type="button" onClick={() => setF(x)} aria-pressed={f === x} className={`rounded-full border px-3 py-1.5 text-[0.8rem] font-medium ${f === x ? "border-ink bg-ink text-white" : "border-line text-muted hover:text-ink"}`}>
              {x} <span className="tabular-nums opacity-70">{n}</span>
            </button>
          ) : null;
        })}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a name" aria-label="Search a name" className="ml-auto h-9 w-full rounded-full border border-line bg-white px-3.5 text-sm sm:w-56" />
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {shown.map((p) => (
          <li key={p.reg} className="flex gap-3 rounded-[14px] border border-line bg-surface p-3">
            <PlayerPhoto src={p.photo} name={p.name} className="h-[76px] w-[60px] shrink-0 rounded-[10px]" sizes="60px" />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold leading-tight">{p.name}</p>
                {p.spi != null && <span className="shrink-0 text-right font-display text-lg leading-none">{p.spi}<span className="block font-mono text-[0.6rem] text-faint">SPI</span></span>}
              </div>
              <p className="mt-0.5 text-[0.8rem] text-muted">{[CATS[p.cat], p.keeper ? "Wicket-keeper" : p.role, p.u35 ? "Under 35" : null].filter(Boolean).join(" · ")}</p>
              {p.m ? (
                <p className="mt-1.5 grid grid-cols-3 gap-x-2 gap-y-0.5 whitespace-nowrap font-mono text-[0.7rem] text-muted">
                  <span>M <b className="text-ink">{n1(p.m)}</b></span><span>Runs <b className="text-ink">{n1(p.runs)}</b></span><span>Avg <b className="text-ink">{n1(p.avg, 1)}</b></span>
                  <span>SR <b className="text-ink">{n1(p.sr)}</b></span><span>Wk <b className="text-ink">{n1(p.wk)}</b></span><span>Econ <b className="text-ink">{n1(p.econ, 2)}</b></span>
                </p>
              ) : <p className="mt-1.5 text-[0.75rem] text-faint">No match figures on record</p>}
            </div>
          </li>
        ))}
      </ul>
      {!shown.length && <p className="py-10 text-center text-sm text-muted">No one matches.</p>}
    </div>
  );
}
