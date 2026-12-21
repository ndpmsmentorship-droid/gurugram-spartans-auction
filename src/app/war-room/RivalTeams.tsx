"use client";

import { useEffect, useMemo, useState } from "react";
import TeamCrest from "@/app/TeamCrest";
import { PlayerPhoto } from "@/app/register/PlayerCard";
import { getHall, onHallChange, type HallView } from "@/lib/hall-client";
import { inr } from "@/lib/auction/rules";
import type { WRPlayer, WRTeam } from "./WarRoom";
import type { SquadChange } from "@/lib/auction/final-results";

// Rival teams (19 Dec 2026): every franchise's buys as they happen, newest first, straight from the auction hall.
// A league-wide strip of the latest buys, then one card per team: what it has left, the most it can bid now under
// the SLL-2 rules, its category counts, and its latest buys. Tap a card for the whole squad (owners and retained too).
const SQUAD = 18, LEGENDS = 2, A_MAX = 6, U35_MAX = 2, BASE_L = 15000, BASE_OTHER = 20000, SEALED_MAX = 150000;

type Buy = { reg: string | null; name: string; team_id: string; price: number; at: number | null; p: WRPlayer | null };

const catOf = (p: WRPlayer | null) => (p?.auction_category === "Special" ? "L" : p?.auction_category ?? null);
const catName = (c: string | null) => (c === "L" ? "Legend" : c === "A" ? "Cat A" : c === "B" ? "Cat B" : "");
function ago(at: number | null, now: number) {
  if (!at) return "";
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  return new Date(at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

// Squad changes after the auction (Nikhil, 21 Dec 2026): the top of the tab, each with its date and time and the
// franchises it touches; the franchise's own changes are marked. Source: `changes` in the saved results.
export function SquadChanges({ changes, teams, myTeamId }: { changes: SquadChange[]; teams: WRTeam[]; myTeamId: string }) {
  const k = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
  const byHall = (name: string) => teams.find((t) => k(t.name) === k(name)); // the page passes team names
  const list = [...changes].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <section className="mt-5 rounded-[16px] border-2 border-red-deep/70 bg-surface p-4 sm:p-5" aria-labelledby="squad-changes">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="squad-changes" className="font-display text-xl uppercase sm:text-2xl">Squad changes after the auction</h2>
        <p className="text-xs text-muted">{list.length ? `${list.length} change${list.length === 1 ? "" : "s"} · newest first` : "None yet"}</p>
      </div>
      <p className="mt-1 max-w-3xl text-sm text-muted">This section is for <b className="text-ink">any change to a franchise&rsquo;s squad</b> after the auction of 19 December: trades, additions, releases and League decisions, with the date and time each was made. Squads below already include them.</p>
      {list.length === 0 ? (
        <p className="mt-3 rounded-[10px] bg-wash px-3 py-2.5 text-sm text-muted">No squad has changed since the auction.</p>
      ) : (
        <ol className="mt-3 divide-y divide-line overflow-hidden rounded-[12px] border border-line">
          {list.map((c) => {
            const ts = c.teams.map(byHall).filter(Boolean) as WRTeam[];
            const mine = ts.some((t) => t.id === myTeamId);
            const when = new Date(c.at);
            return (
              <li key={c.at + c.title} className={`grid gap-x-4 gap-y-1.5 p-3 sm:grid-cols-[130px_1fr] ${mine ? "bg-[#fdeceb]" : "bg-white"}`}>
                <div className="font-mono text-xs text-muted">
                  <b className="block text-[0.82rem] text-ink">{when.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", year: "numeric" })}</b>
                  {when.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" })} IST
                </div>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold leading-tight">
                    <span className="rounded-full bg-ink px-2 py-0.5 font-mono text-[0.62rem] uppercase tracking-wide text-white">{c.kind}</span>
                    {c.title}
                    {mine && <span className="rounded-full bg-red-deep px-2 py-0.5 font-mono text-[0.62rem] uppercase text-white">Your squad</span>}
                  </p>
                  <p className="mt-1 text-[0.85rem] text-muted">{c.detail}</p>
                  {ts.length > 0 && (
                    <p className="mt-1.5 flex flex-wrap gap-3 text-[0.78rem]">
                      {ts.map((t) => <span key={t.id} className="inline-flex items-center gap-1.5"><TeamCrest name={t.name} logoUrl={t.logo_url} size={20} />{t.name}</span>)}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export default function RivalTeams({ teams, players, myTeamId, changes = [] }: { teams: WRTeam[]; players: WRPlayer[]; myTeamId: string; changes?: SquadChange[] }) {
  const [hall, setHall] = useState<HallView>(null);
  const [tried, setTried] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const pull = async () => { const h = await getHall(); if (alive) { setHall(h); setTried(true); } };
    void pull();
    const id = setInterval(pull, 5000);
    const tick = setInterval(() => setNow(Date.now()), 20000);
    const off = onHallChange(() => void pull());
    return () => { alive = false; clearInterval(id); clearInterval(tick); off(); };
  }, []);

  const byReg = useMemo(() => new Map(players.filter((p) => p.reg_id).map((p) => [p.reg_id!, p])), [players]);

  // Bought at the auction, newest first (the hall's order when a sale has no time).
  const buys: Buy[] = useMemo(
    () =>
      (hall?.sold ?? [])
        .map((s, i) => ({ reg: s.reg ?? null, name: s.name ?? "", team_id: s.team_id, price: s.sold_price, at: s.at ?? null, i, p: s.reg ? byReg.get(s.reg) ?? null : null }))
        .sort((a, b) => (b.at ?? b.i) - (a.at ?? a.i))
        .map(({ i, ...b }) => (void i, b)),
    [hall, byReg],
  );

  const cards = useMemo(() => {
    const totals = new Map((hall?.teams ?? []).map((t) => [t.team_id, t]));
    // Hall not connected (before the auction, or the hall laptop is off): every franchise in a group still shows, with
    // the squad it had before the auction (owners and retained players) and its full purse (19 Dec 2026).
    const live = totals.size > 0;
    return teams
      .filter((t) => (live ? totals.has(t.id) : /^group\b/i.test(t.division ?? "")))
      .map((t) => {
        const mine = buys.filter((b) => b.team_id === t.id);
        const before = players.filter((p) => p.team_id === t.id && (p.acquired === "owner" || p.acquired === "retained"));
        const tot = totals.get(t.id) ?? {
          // owners and retained players sit in the squad at their category base, as the hall counts them
          team_id: t.id, count: before.length, spent: before.reduce((a, p) => a + (p.sold_price ?? 0), 0), purse: t.purse_total,
          A: before.filter((p) => catOf(p) === "A").length, B: before.filter((p) => catOf(p) === "B").length,
          L: before.filter((p) => catOf(p) === "L").length, u35: before.filter((p) => p.u35).length,
        };
        const purse = tot.purse ?? t.purse_total;
        const left = purse - tot.spent;
        const places = Math.max(0, SQUAD - tot.count);
        const legendsNeeded = Math.max(0, LEGENDS - tot.L);
        // The most it can bid now on a non-Legend and still fill every other place at base (hall rule, safe limit).
        const maxBid = places ? Math.max(0, Math.min(SEALED_MAX, left - (legendsNeeded * BASE_L + Math.max(0, places - 1 - legendsNeeded) * BASE_OTHER))) : 0;
        const top = mine.reduce<Buy | null>((m, b) => (!m || b.price > m.price ? b : m), null);
        return { t, tot, mine, before, purse, left, places, legendsNeeded, maxBid, top, last: mine[0]?.at ?? 0 };
      })
      .sort((a, b) => Number(b.t.id !== myTeamId) - Number(a.t.id !== myTeamId) || b.last - a.last || a.t.name.localeCompare(b.t.name));
  }, [teams, hall, buys, players, myTeamId]);

  // The groups (19 Dec 2026): the owner's own group first, clearly marked, then the other one.
  const myGroup = teams.find((t) => t.id === myTeamId)?.division ?? null;
  const sections = useMemo(() => {
    const names = [...new Set(cards.map((c) => c.t.division ?? "Other teams"))].sort((a, b) => Number(b === myGroup) - Number(a === myGroup) || a.localeCompare(b));
    return names.map((g) => ({ g, mine: g === myGroup, cards: cards.filter((c) => (c.t.division ?? "Other teams") === g) }));
  }, [cards, myGroup]);

  const teamOf = (id: string) => teams.find((t) => t.id === id);

  if (!hall && !tried) {
    return <p className="mx-auto max-w-[1320px] py-16 text-center text-muted">Connecting to the auction hall…</p>;
  }

  return (
    <div className="mx-auto max-w-[1320px]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow !text-red">{hall?.final ? "Final result · auction of 19 December" : hall?.teams?.length ? "● Live from the hall" : "Before the auction · the hall is not connected"}</p>
          <h1 className="mt-1 text-[2rem] leading-none sm:text-[2.6rem]">Rival teams</h1>
          <p className="mt-2 max-w-xl text-sm text-muted">{hall?.final ? "Every franchise’s squad after the auction: who it took, what it paid and what it has left." : "Every buy the moment the hammer falls: who each franchise has taken, what it has left and the most it can bid now."}</p>
        </div>
        <p className="text-xs tabular-nums text-muted">{buys.length} bought{hall?.final ? "" : " so far"}</p>
      </div>

      <SquadChanges changes={changes} teams={teams} myTeamId={myTeamId} />

      {/* the latest buys across the league */}
      <section className="mt-5 rounded-[16px] border border-[#0b1630] bg-[#0b1630] p-3.5 text-white sm:p-4">
        <p className="label-mono !text-white/60">Latest buys · all teams</p>
        {buys.length === 0 ? (
          <p className="py-6 text-center text-sm text-white/70">No player sold yet.</p>
        ) : (
          <div className="mt-3 flex snap-x gap-2.5 overflow-x-auto pb-1">
            {buys.slice(0, 10).map((b, i) => {
              const t = teamOf(b.team_id);
              const fresh = b.at && now - b.at < 120000;
              return (
                <div key={`${b.reg ?? b.name}-${i}`} className={`relative w-[168px] shrink-0 snap-start overflow-hidden rounded-[12px] border ${fresh ? "border-[#ff7a70]" : "border-white/15"} bg-white/[0.06]`}>
                  <PlayerPhoto src={b.p?.photo_url ?? null} name={b.name} className="h-[150px] w-full" sizes="168px" />
                  {fresh && <span className="absolute left-2 top-2 rounded-full bg-[#c9251d] px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wide">Just sold</span>}
                  <div className="p-2.5">
                    <p className="truncate font-display text-[1.05rem] leading-tight">{b.name}</p>
                    <p className="mt-0.5 font-display text-xl leading-none tabular-nums text-[#ff7a70]">{inr(b.price)}</p>
                    <div className="mt-2 flex items-center gap-1.5 text-[0.72rem] text-white/75">
                      {t && <TeamCrest name={t.name} logoUrl={t.logo_url} size={18} />}
                      <span className="truncate">{t?.name ?? b.team_id}</span>
                    </div>
                    <p className="mt-0.5 text-[0.66rem] text-white/50">{[catName(catOf(b.p)), ago(b.at, now)].filter(Boolean).join(" · ")}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* one card per franchise, by group: the owner's own group first (ours last in it), then the other group */}
      {sections.map(({ g, mine: ownGroup, cards: groupCards }) => (
      <section key={g} className={`mt-6 rounded-[18px] border p-3 sm:p-4 ${ownGroup ? "border-[#0b1630] bg-[color-mix(in_srgb,#0b1630_5%,transparent)]" : "border-line"}`}>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 px-1">
          <div className="flex items-center gap-2.5">
            <span className={`grid h-9 w-9 place-items-center rounded-full font-display text-lg ${ownGroup ? "bg-[#0b1630] text-white" : "bg-wash text-ink"}`}>{g.replace(/^Group\s*/i, "").slice(0, 2)}</span>
            <div>
              <h2 className="font-display text-2xl leading-none">{g}</h2>
              <p className="mt-0.5 text-[0.75rem] text-muted">{ownGroup ? "Your group · the teams you play in the league stage" : "The other group"} · {groupCards.length} bidding teams</p>
            </div>
          </div>
          {ownGroup && <span className="rounded-full bg-[#c9251d] px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-white">Your group</span>}
        </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {groupCards.map(({ t, tot, mine, before, purse, left, places, legendsNeeded, maxBid, top }) => {
          const ours = t.id === myTeamId;
          const isOpen = open === t.id;
          return (
            <article key={t.id} className={`flex flex-col rounded-[16px] border bg-surface p-3.5 shadow-[var(--elev-sm)] sm:p-4 ${ours ? "border-[var(--gold-line)]" : "border-line"}`}>
              <header className="flex items-center gap-3">
                <TeamCrest name={t.name} logoUrl={t.logo_url} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-xl leading-tight">{t.name}</p>
                  <p className="text-[0.72rem] text-muted">{ours ? "Your team · " : ""}{mine.length} bought · {tot.count}/{SQUAD} in squad</p>
                </div>
              </header>

              {/* squad fill */}
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-wash" aria-hidden>
                <span className="block h-full rounded-full bg-ink" style={{ width: `${Math.min(100, (tot.count / SQUAD) * 100)}%` }} />
              </div>

              <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-[10px] bg-wash px-2 py-2">
                  <dt className="label-mono">Purse left</dt>
                  <dd className="mt-1 font-display text-lg leading-none tabular-nums">{inr(left)}</dd>
                </div>
                <div className="rounded-[10px] bg-wash px-2 py-2">
                  <dt className="label-mono">{hall?.final ? "Places open" : "Max bid now"}</dt>
                  <dd className="mt-1 font-display text-lg leading-none tabular-nums text-red">{hall?.final ? places : !hall?.teams?.length ? "—" : places ? inr(maxBid) : "Full"}</dd>
                </div>
                <div className="rounded-[10px] bg-wash px-2 py-2">
                  <dt className="label-mono">Spent</dt>
                  <dd className="mt-1 font-display text-lg leading-none tabular-nums">{inr(tot.spent)}</dd>
                </div>
              </dl>

              <div className="mt-2.5 flex flex-wrap gap-1.5 text-[0.72rem]">
                <Pill warn={tot.L < LEGENDS && places <= legendsNeeded + 1}>Legends {tot.L}/{LEGENDS}</Pill>
                <Pill warn={tot.A >= A_MAX}>Cat A {tot.A}/{A_MAX}</Pill>
                <Pill>Cat B {tot.B}</Pill>
                <Pill warn={tot.u35 >= U35_MAX}>Under 35 {tot.u35}/{U35_MAX}</Pill>
                {purse > 500000 && <Pill>Top-up taken</Pill>}
              </div>

              <p className="label-mono mt-4">Latest buys</p>
              {mine.length === 0 ? (
                <p className="mt-2 text-sm text-muted">Nothing bought yet.</p>
              ) : (
                <ul className="mt-1.5 divide-y divide-line">
                  {(isOpen ? mine : mine.slice(0, 4)).map((b, i) => (
                    <li key={`${b.reg ?? b.name}-${i}`} className="flex items-center gap-2.5 py-2">
                      <PlayerPhoto src={b.p?.photo_url ?? null} name={b.name} className="h-11 w-9 shrink-0 rounded-[8px]" sizes="40px" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[0.9rem] font-semibold leading-tight">{b.name}{b === top && mine.length > 1 && <span className="ml-1.5 rounded-full bg-[color-mix(in_srgb,var(--red)_10%,transparent)] px-1.5 py-0.5 text-[0.6rem] font-bold uppercase tracking-wide text-red-deep">Top buy</span>}</p>
                        <p className="text-[0.7rem] text-muted">{[catName(catOf(b.p)), b.p?.primary_role, ago(b.at, now)].filter(Boolean).join(" · ")}</p>
                      </div>
                      <b className="shrink-0 font-display text-[1.05rem] tabular-nums">{inr(b.price)}</b>
                    </li>
                  ))}
                </ul>
              )}

              {isOpen && before.length > 0 && (
                <>
                  <p className="label-mono mt-3">Before the auction</p>
                  <ul className="mt-1 flex flex-wrap gap-1.5">
                    {before.map((p) => (
                      <li key={p.id} className="rounded-full border border-line px-2 py-0.5 text-[0.72rem]">
                        {p.full_name} <span className="text-faint">· {p.acquired === "owner" ? "Owner" : "Retained"}{catOf(p) ? ` · ${catName(catOf(p))}` : ""}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <button type="button" onClick={() => setOpen(isOpen ? null : t.id)} className="mt-auto pt-3 text-left text-[0.8rem] font-semibold text-red-deep hover:underline">
                {isOpen ? "Show less" : `Whole squad (${tot.count}) →`}
              </button>
            </article>
          );
        })}
      </div>
      </section>
      ))}
    </div>
  );
}

function Pill({ children, warn = false }: { children: React.ReactNode; warn?: boolean }) {
  return <span className={`rounded-full border px-2 py-0.5 font-medium ${warn ? "border-red text-red-deep" : "border-line text-muted"}`}>{children}</span>;
}
