"use client";

import { useMemo, useState } from "react";
import TeamCrest from "@/app/TeamCrest";
import type { CalFixture, MatchCalendar as Cal } from "@/lib/match-calendar";

// Match calendar (Nikhil, 21 Dec 2026, design approved the same day): next match, the season's months with match
// days marked, and every weekend's fixtures with "Our matches / All matches". Data: src/lib/match-calendar.ts.
const MONTHS = [[2027, 0], [2027, 1], [2027, 2]] as const;
const DIRECTIONS = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("Essex Farms Cricket Club & Academy, Chhawla, New Delhi");
const d = (iso: string) => new Date(`${iso}T00:00:00+05:30`);
const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => d(iso).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", ...o });
const time = (slot: string) => { const [h, m] = slot.split(":").map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
const stageName = (f: CalFixture) => (f.stage === "semi" ? "Semi-final" : f.stage === "final" ? "Final" : f.stage === "third" ? "Third place" : f.group ?? "League");

function ics(team: string, list: CalFixture[]) {
  const z = (n: number) => String(n).padStart(2, "0");
  const stamp = (iso: string, slot: string, plusMin = 0) => {
    const t = new Date(`${iso}T${slot}:00+05:30`).getTime() + plusMin * 60000;
    const u = new Date(t);
    return `${u.getUTCFullYear()}${z(u.getUTCMonth() + 1)}${z(u.getUTCDate())}T${z(u.getUTCHours())}${z(u.getUTCMinutes())}00Z`;
  };
  const esc = (s: string) => s.replace(/[\\,;]/g, (c) => "\\" + c);
  const ev = list.map((f) => {
    const opp = f.home.name === team ? f.away.name : f.home.name;
    return ["BEGIN:VEVENT", `UID:sll2-m${f.no}@playfulventures.co.in`, `DTSTAMP:${stamp(f.date, f.slot)}`, `DTSTART:${stamp(f.date, f.slot)}`, `DTEND:${stamp(f.date, f.slot, 180)}`,
      `SUMMARY:${esc(`SLL-2: ${team} v ${opp}`)}`, `LOCATION:${esc(f.venue)}`, `DESCRIPTION:${esc(`${stageName(f)}, match ${f.no}`)}`, "END:VEVENT"].join("\r\n");
  });
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Playful Ventures//SLL-2//EN", "CALSCALE:GREGORIAN", ...ev, "END:VCALENDAR"].join("\r\n");
  const url = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" }));
  Object.assign(document.createElement("a"), { href: url, download: `${team} - SLL-2 matches.ics` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Side({ s }: { s: CalFixture["home"] }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      {s.id ? <TeamCrest name={s.name} logoUrl={s.logo} size={26} /> : <span className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full bg-wash text-xs text-faint">?</span>}
      <span className="truncate text-sm font-medium">{s.name}</span>
    </span>
  );
}

export default function MatchCalendar({ cal, myTeamId, myTeam, logo, isAdmin }: { cal: Cal; myTeamId: string; myTeam: string; logo: string | null; isAdmin: boolean }) {
  const [only, setOnly] = useState(false);
  const show = cal.published || isAdmin;
  const mine = useMemo(() => (show ? cal.fixtures.filter((f) => f.home.id === myTeamId || f.away.id === myTeamId) : []), [cal, myTeamId, show]);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const next = mine.find((f) => f.date >= today) ?? null;
  const first = cal.fixtures[0]?.date, last = cal.fixtures[cal.fixtures.length - 1]?.date;
  const myDays = new Set(mine.map((f) => f.date));
  const allDays = new Set(cal.fixtures.map((f) => f.date));
  const finals = new Set(cal.fixtures.filter((f) => f.stage !== "group").map((f) => f.date));
  // A weekend = a Saturday and the Sunday after it.
  const weekends = useMemo(() => {
    const m = new Map<string, CalFixture[]>();
    for (const f of cal.fixtures) {
      const x = new Date(`${f.date}T00:00:00Z`); const sat = new Date(x.getTime() - (x.getUTCDay() === 0 ? 86400000 : 0));
      const k = sat.toISOString().slice(0, 10);
      m.set(k, [...(m.get(k) ?? []), f]);
    }
    return [...m.values()];
  }, [cal]);
  const days = next ? Math.max(0, Math.round((d(next.date).getTime() - d(today).getTime()) / 86400000)) : null; // both at IST midnight
  const opp = next ? (next.home.id === myTeamId ? next.away : next.home) : null;

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      {!cal.published && (
        <p className="rounded-[12px] border border-gold/40 bg-[#fbf3df] px-4 py-3 text-sm text-gold">
          {isAdmin ? "Admin preview: owners see dates and times only. The fixtures below are the stored draft; switch them on (owners-private/calendar.json) once the draw is entered." : "The fixtures will appear here after the draw. Dates, times and the venue are final."}
        </p>
      )}

      <section className="grid gap-5 rounded-[16px] bg-gradient-to-br from-[#14274e] to-[#0b1630] p-5 text-white sm:p-6 md:grid-cols-[1fr_auto] md:items-center">
        <div className="min-w-0">
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-[#f3cf6b]">{next ? `Your next match · ${stageName(next)} · Match ${next.no}` : "Season 2 · Essex Farms, Chhawla"}</p>
          {next && opp ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <TeamCrest name={myTeam} logoUrl={logo} size={52} />
              <b className="font-display text-xl uppercase sm:text-3xl">{myTeam}</b>
              <i className="font-mono text-sm not-italic text-white/60">v</i>
              {opp.id && <TeamCrest name={opp.name} logoUrl={opp.logo} size={52} />}
              <b className="font-display text-xl uppercase sm:text-3xl">{opp.name}</b>
            </div>
          ) : (
            <p className="mt-2 font-display text-2xl uppercase sm:text-3xl">{first ? `${fmt(first, { day: "numeric", month: "short" })} – ${fmt(last!, { day: "numeric", month: "short", year: "numeric" })}` : "Schedule coming soon"}</p>
          )}
          {next && (
            <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#dfe7f6]">
              <b className="text-white">{fmt(next.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</b>
              <span>Starts <b className="text-white">{time(next.slot)}</b></span>
              <span>{next.venue}</span>
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2.5">
            {mine.length > 0 && cal.published && (
              <button type="button" onClick={() => ics(myTeam, mine)} className="h-10 rounded-full bg-accent px-4 text-sm font-semibold text-white">Add all our matches to my phone calendar</button>
            )}
            {cal.published && (
              <a href={`/spartansscout/api/reports/calendar?team=${encodeURIComponent(myTeam)}`} className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-ink hover:bg-white/90">
                <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m0 0-5-5m5 5 5-5M5 21h14" /></svg>
                Download PDF
              </a>
            )}
            <a href={DIRECTIONS} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-full border border-white/35 px-4 text-sm font-semibold">Directions</a>
          </div>
        </div>
        {days !== null && (
          <div className="rounded-[12px] bg-white/10 px-6 py-3.5 text-center">
            <b className="block font-display text-5xl leading-none">{days}</b>
            <span className="text-xs text-white/75">{days === 1 ? "day to go" : "days to go"}</span>
          </div>
        )}
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[300px_1fr]">
        <aside className="rounded-[16px] border border-line bg-surface p-4 sm:p-5">
          <p className="label-mono">Season at a glance</p>
          {first && <h2 className="mb-3 mt-0.5 font-display text-2xl uppercase">{fmt(first, { day: "numeric", month: "short" })} – {fmt(last!, { day: "numeric", month: "short", year: "numeric" })}</h2>}
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
            {MONTHS.map(([y, m]) => {
              const start = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
              return (
                <div key={m}>
                  <h5 className="mb-1.5 font-display text-sm uppercase tracking-wide">{new Date(Date.UTC(y, m, 1)).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })}</h5>
                  <div className="grid grid-cols-7 gap-[3px] text-center">
                    {["M", "T", "W", "T", "F", "S", "S"].map((x, i) => <span key={i} className="font-mono text-[0.62rem] text-faint">{x}</span>)}
                    {Array.from({ length: start }, (_, i) => <span key={`b${i}`} />)}
                    {Array.from({ length: n }, (_, i) => {
                      const iso = `${y}-${String(m + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
                      const c = finals.has(iso) ? "bg-[#fbf3df] font-bold text-gold ring-1 ring-inset ring-[#ddbd78]" : myDays.has(iso) ? "bg-red-deep font-semibold text-white" : allDays.has(iso) ? "bg-wash font-semibold" : "";
                      return <span key={iso} className={`h-7 rounded-[7px] text-xs leading-7 ${c}`}>{i + 1}</span>;
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-3 flex flex-wrap gap-3 text-xs text-muted">
            {show && <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-[3px] bg-red-deep align-[-1px]" />Our match</span>}
            <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-[3px] bg-wash align-[-1px]" />Match day</span>
            <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-[3px] bg-[#fbf3df] ring-1 ring-[#ddbd78] align-[-1px]" />Semis &amp; final</span>
          </p>
          {mine.length > 0 && (
            <>
              <h5 className="mt-5 font-display text-sm uppercase tracking-wide">Our {mine.filter((f) => f.stage === "group").length} league matches</h5>
              <ul className="mt-1.5 text-[0.82rem]">
                {mine.map((f) => (
                  <li key={f.no} className="flex gap-2 border-t border-line py-1.5">
                    <b className="w-[84px] shrink-0">{fmt(f.date, { weekday: "short", day: "numeric", month: "short" })}</b>
                    <span className="text-muted">{time(f.slot)} v {f.home.id === myTeamId ? f.away.name : f.home.name}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>

        <section className="rounded-[16px] border border-line bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="label-mono">Fixtures</p>
              <h2 className="font-display text-2xl uppercase">Weekend by weekend</h2>
              <p className="mt-0.5 text-[0.82rem] text-muted">All matches at {cal.venue}. Three slots a day: 8:00 AM, 11:30 AM and 3:00 PM.</p>
            </div>
            {show && mine.length > 0 && (
              <div className="flex rounded-full bg-wash p-[3px]" role="group" aria-label="Which matches">
                {[false, true].map((v) => (
                  <button key={String(v)} type="button" onClick={() => setOnly(v)} aria-pressed={only === v} className={`rounded-full px-3.5 py-1.5 text-[0.82rem] font-medium ${only === v ? "bg-ink text-white" : "text-muted"}`}>{v ? "Our matches" : "All matches"}</button>
                ))}
              </div>
            )}
          </div>
          {weekends.map((fs, i) => {
            const plays = fs.some((f) => f.home.id === myTeamId || f.away.id === myTeamId);
            const isFinals = fs.every((f) => f.stage !== "group");
            const list = only ? fs.filter((f) => f.home.id === myTeamId || f.away.id === myTeamId) : fs;
            if (only && !list.length) return null;
            const a = fs[0].date, b = fs[fs.length - 1].date;
            return (
              <div key={a} className="mt-4">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <h4 className="font-display text-base uppercase tracking-wide">
                    {isFinals ? "Finals weekend" : `Weekend ${i + 1}`}{" "}
                    <small className="ml-1 font-sans text-[0.8rem] normal-case tracking-normal text-muted">{a === b ? fmt(a, { day: "numeric", month: "short" }) : `${fmt(a, { day: "numeric" })}–${fmt(b, { day: "numeric", month: "short" })}`}</small>
                  </h4>
                  {show && !plays && !isFinals && <span className="rounded-full bg-[#fbf3df] px-2.5 py-0.5 font-mono text-[0.68rem] text-gold">Your rest weekend</span>}
                </div>
                {list.map((f) => {
                  const me = f.home.id === myTeamId || f.away.id === myTeamId;
                  return (
                    <div key={f.no} className={`grid grid-cols-[88px_1fr] items-center gap-x-3 gap-y-1 border-t border-line px-2.5 py-2 sm:grid-cols-[110px_1fr_auto] ${me ? "rounded-[6px] bg-[#fdeceb] shadow-[inset_3px_0_0_#bc2423]" : "even:bg-[#f9fbfe]"}`}>
                      <div>
                        <b className="block text-[0.82rem]">{fmt(f.date, { weekday: "short", day: "numeric", month: "short" })}</b>
                        <span className="font-mono text-xs text-muted">{time(f.slot)}</span>
                      </div>
                      {show ? (
                        <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
                          <Side s={f.home} /><span className="hidden font-mono text-[0.7rem] text-faint sm:inline">v</span><Side s={f.away} />
                        </div>
                      ) : (
                        <span className="text-sm text-muted">{f.stage === "group" ? "Teams after the draw" : stageName(f)}</span>
                      )}
                      <span className="col-span-2 font-mono text-[0.68rem] text-faint sm:col-span-1 sm:text-right">{show || f.stage !== "group" ? stageName(f) : "League"} · M{f.no}{f.result ? ` · ${f.result}` : ""}</span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
