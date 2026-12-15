"use client";

import { useEffect, useState } from "react";

// The bold countdown to the first ball of Season 2 (Nikhil, 15 Dec 2026): Match 01, Sat 23 Jan 2027, 8 AM IST.
// The same file is in both repos (playful-site and gurugram-spartans-auction): change them together.
// Shows dashes until mounted so the server and client never disagree about "now".
export const MATCH_ONE = "2027-01-23T08:00:00+05:30";

const UNITS: [string, number][] = [["Days", 864e5], ["Hrs", 36e5], ["Min", 6e4], ["Sec", 1e3]];

export default function MatchOne({ className = "" }: { className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  const left = now === null ? null : Math.max(0, new Date(MATCH_ONE).getTime() - now);

  return (
    <section aria-label="Countdown to Match 01" className={`text-white ${className}`} style={{ background: "linear-gradient(100deg, #8f1410 0%, #c9251d 55%, #a81a14 100%)" }}>
      <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-4 px-4 py-5 text-center sm:px-7 md:flex-row md:text-left">
        <div>
          <p className="font-display text-[2.9rem] font-bold uppercase leading-[0.9] sm:text-6xl">Match 01</p>
          <p className="mt-2 font-display text-xl font-semibold uppercase leading-tight tracking-[0.03em] sm:text-2xl">Saturday 23 January 2027</p>
          <p className="mt-1 text-sm font-medium text-white/90">First ball 8:00 AM · Essex Farms, New Delhi</p>
        </div>
        {left === 0 ? (
          <p className="font-display text-3xl font-bold uppercase sm:text-4xl">Season 2 is under way</p>
        ) : (
          <div className="flex gap-2 sm:gap-3" role="timer" aria-live="off">
            {UNITS.map(([u, ms], i) => {
              const v = left === null ? null : Math.floor((i === 0 ? left : left % UNITS[i - 1][1]) / ms);
              return (
                <div key={u} className="text-center">
                  <span className="num grid h-[4.5rem] w-[4.5rem] place-items-center rounded-[12px] bg-white font-display text-[2.6rem] font-bold leading-none text-[#a81a14] shadow-lg sm:h-24 sm:w-24 sm:text-[3.6rem]">
                    {v === null ? "––" : String(v).padStart(2, "0")}
                  </span>
                  <span className="mt-1.5 block text-xs font-bold uppercase tracking-[0.12em]">{u}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
