"use client";

import { useState } from "react";
import { PlayerPhoto } from "@/app/register/PlayerCard";
import TeamCrest from "@/app/TeamCrest";
import { inr } from "@/lib/auction/rules";
import type { MySquad as Squad, SquadPlayer } from "@/lib/my-squad";

// My squad (Nikhil, 20 Dec 2026): the final squad after the auction, with WhatsApp, email and auction reel per player.
const CATS = { A: "Category A", B: "Category B", L: "Legend" } as const;
const FILTERS = ["All", "Category A", "Category B", "Legend", "Under 35", "35–39", "40+"] as const;
const how = (p: SquadPlayer) => (p.note ? (p.note.startsWith("Traded") ? `${p.note} · bought for ${inr(p.price ?? 0)}` : `${p.note} · ${inr(p.price ?? 0)}`) : p.how === "bought" ? `Bought · ${inr(p.price ?? 0)}` : p.how === "owner" ? "Owner" : "Retained");
const fits = (p: SquadPlayer, f: string) => f === "All" || CATS[p.cat] === f || p.band === f;

export default function MySquad({ squad, logo, teamName }: { squad: Squad | null; logo: string | null; teamName: string }) {
  const [f, setF] = useState<string>("All");
  if (!squad) return <p className="mx-auto max-w-[900px] py-16 text-center text-muted">No final squad to show for {teamName}. Refresh the page, or message the league if it stays empty.</p>;
  const sure = squad.players.filter((p) => !p.hold);
  const shown = squad.players.filter((p) => fits(p, f));
  const n = (x: string) => sure.filter((p) => fits(p, x)).length;
  return (
    <div className="mx-auto max-w-[1000px]">
      <header className="flex items-center gap-3 sm:gap-4">
        <TeamCrest name={squad.team} logoUrl={logo} size={60} />
        <div className="min-w-0">
          <h1 className="text-[1.8rem] leading-none sm:text-[2.6rem]">{squad.team}</h1>
          <p className="mt-1.5 text-sm text-muted">{squad.count} of 18 players · {inr(squad.spent)} spent · {inr(squad.left)} left</p>
        </div>
      </header>
      <a href="/spartansscout/api/reports/selected-players" className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-ink/90">
        <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m0 0-5-5m5 5 5-5M5 21h14" /></svg>
        Selected Players Report (PDF)
      </a>
      <p className="mt-4 max-w-2xl text-sm text-muted">Tap a name to open the player&rsquo;s CricHeroes profile. Contact your players directly. Phone numbers and emails here are for your franchise only: please don&rsquo;t pass them on.</p>

      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter the squad">
        {FILTERS.filter((x) => n(x) > 0).map((x) => (
          <button key={x} type="button" onClick={() => setF(x)} aria-pressed={f === x} className={`rounded-full border px-3 py-1.5 text-[0.8rem] font-medium ${f === x ? "border-ink bg-ink text-white" : "border-line text-muted hover:text-ink"}`}>
            {x} <span className="tabular-nums opacity-70">{n(x)}</span>
          </button>
        ))}
      </div>

      <ul className="mt-4 divide-y divide-line overflow-hidden rounded-[16px] border border-line bg-surface">
        {shown.map((p) => (
          <li key={p.reg} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <PlayerPhoto src={p.photo} name={p.name} className="h-16 w-[52px] shrink-0 rounded-[10px]" sizes="52px" />
              <div className="min-w-0">
                <p className="font-semibold leading-tight">
                  {p.ch ? (
                    <a href={p.ch} target="_blank" rel="noopener noreferrer" title={`${p.name} on CricHeroes`} className="underline decoration-line decoration-2 underline-offset-[3px] hover:text-red hover:decoration-red">
                      {p.name}
                      <svg aria-hidden viewBox="0 0 24 24" className="ml-1 inline h-3 w-3 align-[-1px] opacity-60" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
                    </a>
                  ) : p.name}
                </p>
                <p className="mt-0.5 text-[0.8rem] text-muted">{[CATS[p.cat], p.band && p.ageEx ? `${p.band} · Exception` : p.band, p.keeper ? "Wicket-keeper" : p.role].filter(Boolean).join(" · ")}</p>
                <p className="mt-0.5 text-[0.8rem] font-medium">{p.hold ? <span className="text-red-deep">On hold: the League will confirm</span> : how(p)}</p>
                {p.email && <p className="mt-0.5 break-all text-[0.8rem] text-muted">{p.email}</p>}
              </div>
            </div>
            {!p.hold && (
              <div className="flex flex-wrap gap-2 sm:justify-end">
                {p.phone && (
                  <a href={`https://wa.me/91${p.phone}`} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${p.name}`} title={`+91 ${p.phone.slice(0, 5)} ${p.phone.slice(5)}`} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0b7a43] px-4 text-sm font-semibold text-white hover:bg-[#096336]">
                    <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M3 21l1.6-4.6A8.5 8.5 0 1 1 8 19.6L3 21Z" /></svg>
                    WhatsApp
                  </a>
                )}
                {p.email && <a href={`mailto:${p.email}`} aria-label={`Email ${p.name}`} className="inline-flex h-10 items-center rounded-full border border-line px-4 text-sm font-semibold hover:border-ink">Email</a>}
                {p.reel ? (
                  <a href={p.reel} target="_blank" rel="noopener noreferrer" aria-label={`Auction reel of ${p.name}`} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-line px-4 text-sm font-semibold hover:border-ink sm:w-32"><span aria-hidden>▶</span> Reel</a>
                ) : (
                  // No reel yet (and owners and retained players were never auctioned): no text at all (Nikhil, 21 Dec),
                  // just the empty width so the buttons stay lined up on wide screens.
                  <span aria-hidden className="hidden sm:inline-block sm:w-32" />
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
