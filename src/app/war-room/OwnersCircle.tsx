"use client";

import { useMemo, useState, type ReactNode } from "react";
import Image from "next/image";
import type { CircleTeam, CircleRecs } from "@/lib/owners-directory";
import sllCrest from "@/app/brand/crest.png";

// Owners' Circle tab: who owns each SLL-2 franchise, what they do, and how to reach them.
// Data comes from the server only for real owners and admins (see src/lib/owners-directory.ts).
// Each franchise's retained players and recommendations are shown (Nikhil, 10 Dec 2026; retentions were left out on 4 Dec).
// Look (Nikhil, 10 Dec 2026: "minimalistic, elite and posh"): a private members' room on deep navy, brand-red
// hairlines, Cormorant serif for names, mono small caps for labels. Contact actions stay pinned to the card
// bottom so they line up across a row whatever the bio length (Nikhil, 4 Dec 2026).

const fmtPhone = (p: string) => `+91 ${p.slice(0, 5)} ${p.slice(5)}`;
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
const two = (n: number) => String(n).padStart(2, "0");

// Season 1 honours (Nikhil, 10 Dec 2026): champions ACCI at 01 (brand red), runners-up Goan Monks at 02 (silver), both lit up brightly.
// Set here, not in the private directory.json, so the order and badges don't depend on that file.
type Tone = "red" | "silver";
const HONOURS: Record<string, { label: string; tone: Tone; rank: number }> = {
  "ACCI Disruptors": { label: "Season 1 Champions", tone: "red", rank: 0 },
  "Goa Monks Cricket Club": { label: "Season 1 Runners-up", tone: "silver", rank: 1 },
};
const TONE: Record<Tone, { box: string; badge: string; num: string; ring: string; dot: string }> = {
  red: {
    box: "border-[#e8352b]/80 bg-gradient-to-b from-[#e8352b]/[0.18] via-[#bc2423]/[0.06] to-transparent shadow-[0_0_70px_-18px_rgba(232,53,43,0.7)]",
    badge: "bg-gradient-to-r from-[#e8352b] via-[#bc2423] to-[#e8352b] text-white shadow-[0_0_22px_-2px_rgba(232,53,43,0.9)]",
    num: "text-[#ff6b5f]",
    ring: "ring-[#e8352b]",
    dot: "text-[#ff6b5f]",
  },
  silver: {
    box: "border-[#dfe5ef]/60 bg-gradient-to-b from-[#dfe5ef]/[0.13] via-[#dfe5ef]/[0.04] to-transparent shadow-[0_0_70px_-18px_rgba(223,229,239,0.5)]",
    badge: "bg-gradient-to-r from-[#ffffff] via-[#c7d0de] to-[#ffffff] text-[#0b1630] shadow-[0_0_22px_-2px_rgba(223,229,239,0.75)]",
    num: "text-[#e6ebf3]",
    ring: "ring-[#dfe5ef]",
    dot: "text-[#e6ebf3]",
  },
};
const honour = (team: string) => HONOURS[team] ?? null;

// palette: navy room, ivory type, brand-kit red accents (Nikhil, 10 Dec 2026: "instead of gold use brand kit red")
const ROOM = "bg-[#0b1630] text-[#f4ede0] [background-image:radial-gradient(120%_70%_at_50%_-10%,#1b3263_0%,transparent_60%)]";
const GOLD = "text-[#ff6b5f]"; // brand-red tint for small text (brand #bc2423 is ~2.5:1 on navy)
// globals.css styles every h1-h3 as Oswald capitals (unlayered, so it beats utilities): undo that here.
const SERIF_H = "!font-serif !font-medium !normal-case !tracking-normal";
const KICKER = "font-mono text-[0.62rem] uppercase tracking-[0.28em]";

export default function OwnersCircle({
  teams,
  myTeam,
  logos,
  recs = {},
}: {
  teams: CircleTeam[] | null;
  myTeam: string;
  logos: Record<string, string | null>;
  recs?: CircleRecs;
}) {
  const [q, setQ] = useState("");
  // Season 1 champions, then runners-up, then your own franchise, then the deck order; numbering follows this order
  const ordered = useMemo(() => {
    const rank = (t: string) => honour(t)?.rank ?? (t === myTeam ? 2 : 3);
    return teams ? [...teams].sort((a, b) => rank(a.team) - rank(b.team)) : [];
  }, [teams, myTeam]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const all = ordered.map((t, i) => ({ t, n: i + 1 }));
    if (!s) return all;
    return all
      .map(({ t, n }) => ({
        n,
        t: t.team.toLowerCase().includes(s) ? t : { ...t, owners: t.owners.filter((o) => `${o.name} ${o.bio}`.toLowerCase().includes(s)) },
      }))
      .filter(({ t }) => t.owners.length);
  }, [ordered, q]);

  if (!teams) {
    return (
      <section className={`mx-auto max-w-[640px] rounded-[22px] px-6 py-14 text-center sm:px-12 ${ROOM}`}>
        <p className={`${KICKER} ${GOLD}`}>Private · Owners only</p>
        <h2 className={`mt-4 text-5xl !leading-none ${SERIF_H}`}>
          The <em className="!font-normal">Owners&rsquo;</em> Circle
        </h2>
        <p className="mx-auto mt-5 max-w-[42ch] text-sm leading-relaxed text-[#f4ede0]/70">
          Each owner&rsquo;s introduction and contact details open when you sign in with your own team&rsquo;s login.
        </p>
      </section>
    );
  }

  const total = teams.reduce((n, t) => n + t.owners.length, 0);
  return (
    <div className={`mx-auto max-w-[1280px] overflow-hidden rounded-[22px] ${ROOM}`}>
      {/* masthead */}
      <header className="px-5 pb-8 pt-12 text-center sm:px-10 sm:pt-16">
        <p className={`${KICKER} ${GOLD}`}>
          <span className="hidden sm:inline">Shanti Devi Legend&rsquo;s League</span>
          <span className="sm:hidden">SLL</span> · Season II
        </p>
        <div className="mt-5 flex items-center justify-center gap-4 sm:gap-7">
          <Image
            src={sllCrest}
            alt="SLL crest"
            className="h-[84px] w-auto shrink-0 drop-shadow-[0_6px_18px_rgba(232,53,43,0.35)] sm:h-[132px]"
            priority
          />
          <span aria-hidden className="h-16 w-px shrink-0 bg-gradient-to-b from-transparent via-[#e8352b]/70 to-transparent sm:h-24" />
          <h2 className={`text-left text-[2.5rem] !leading-[0.95] sm:text-7xl ${SERIF_H}`}>
            The <em className="!font-normal">Owners&rsquo;</em>
            <br className="sm:hidden" /> Circle
          </h2>
        </div>
        <div className="mx-auto mt-6 flex items-center justify-center gap-4" aria-hidden>
          <span className="h-px w-14 bg-gradient-to-r from-transparent to-[#e8352b]/70" />
          <span className={`text-[0.7rem] ${GOLD}`}>◆</span>
          <span className="h-px w-14 bg-gradient-to-l from-transparent to-[#e8352b]/70" />
        </div>
        <p className="mt-6 font-mono text-[0.7rem] uppercase tracking-[0.22em] text-[#f4ede0]/75">
          {total} owners <span className={GOLD}>·</span> {teams.length} franchises
        </p>
        <p className="mx-auto mt-3 max-w-[52ch] font-serif text-lg italic leading-snug text-[#f4ede0]/70">
          Call, message or write to anyone here. Kept within the league, for owners only.
        </p>
        <label className="mx-auto mt-8 flex max-w-sm items-center gap-3 border-b border-[#f4ede0]/25 pb-2 transition-colors focus-within:border-[#e8352b]">
          <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[#f4ede0]/55" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m20 20-4.2-4.2" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search a name, team or company"
            aria-label="Search owners"
            className="w-full bg-transparent text-sm text-[#f4ede0] caret-[#e8352b] outline-none placeholder:text-[#f4ede0]/45"
          />
        </label>
      </header>

      {/* index of franchises */}
      <nav aria-label="Franchises" className="border-y border-[#e8352b]/15 bg-black/10">
        <ol className="mx-auto flex max-w-[1100px] gap-x-6 gap-y-2 overflow-x-auto px-5 py-3.5 sm:flex-wrap sm:justify-center sm:px-10 [scrollbar-width:none]">
          {shown.map(({ t, n }) => (
            <li key={t.slug} className="shrink-0">
              <a href={`#oc-${t.slug}`} className="group inline-flex items-baseline gap-1.5 whitespace-nowrap text-[0.78rem] text-[#f4ede0]/75 transition-colors hover:text-[#f4ede0]">
                <span className={`font-mono text-[0.6rem] ${GOLD}`}>{two(n)}</span>
                <span className={`border-b border-transparent group-hover:border-[#e8352b]/60 ${honour(t.team) ? "font-semibold text-[#f4ede0]" : ""}`}>{t.team}</span>
                {honour(t.team) && <span aria-hidden className={`text-[0.6rem] ${TONE[honour(t.team)!.tone].dot}`}>★</span>}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="px-4 pb-14 sm:px-10">
        {shown.map(({ t, n }) => {
          const logo = logos[t.team];
          const mine = t.team === myTeam;
          const h = honour(t.team);
          const tone = h ? TONE[h.tone] : null;
          return (
            <section
              key={t.slug}
              id={`oc-${t.slug}`}
              className={tone ? `mt-10 scroll-mt-32 rounded-[22px] border p-4 sm:mt-12 sm:p-7 ${tone.box}` : "scroll-mt-32 pt-12 sm:pt-14"}
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                <span className={`font-serif text-3xl italic leading-none ${tone ? tone.num : GOLD}`}>{two(n)}</span>
                {logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logo} alt="" className={`h-11 w-11 shrink-0 rounded-full bg-[#f4ede0] object-contain p-1 ${tone ? `ring-2 ${tone.ring}` : "ring-1 ring-[#e8352b]/50"}`} />
                ) : (
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full font-serif text-lg ring-1 ring-[#e8352b]/50">{initials(t.team)}</span>
                )}
                <h3 className={`min-w-0 text-[1.7rem] !leading-[1.05] sm:text-4xl ${SERIF_H}`}>{t.team}</h3>
                </div>
                <span className="flex flex-wrap gap-2">
                  {h && tone && (
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[0.64rem] font-semibold uppercase tracking-[0.2em] ${tone.badge}`}>
                      <span aria-hidden>★</span>
                      {h.label}
                    </span>
                  )}
                  {mine && <span className={`rounded-full border border-[#e8352b]/60 px-2.5 py-1 ${KICKER} !tracking-[0.2em] ${GOLD}`}>Your franchise</span>}
                  {t.chip && !h && <span className={`rounded-full border border-[#f4ede0]/20 px-2.5 py-1 ${KICKER} !tracking-[0.2em] text-[#f4ede0]/75`}>{t.chip}</span>}
                </span>
              </div>
              <div className="mt-5 h-px bg-gradient-to-r from-[#e8352b]/45 via-[#e8352b]/15 to-transparent" />

              <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {t.owners.map((o) => (
                  // Square portrait, twice the old circle (Nikhil, 10 Dec 2026: "make it square, bigger"). Kept at ~150px:
                  // most photos are 320px, so this stays sharp on phones. Faces sit high in the frames, hence object-top bias.
                  <li
                    key={o.name}
                    className={`flex h-full flex-col rounded-[18px] border bg-white/[0.035] p-4 transition-colors sm:p-5 ${
                      tone ? `${h!.tone === "red" ? "border-[#e8352b]/40" : "border-[#dfe5ef]/30"} hover:border-[#f4ede0]/60` : "border-[#f4ede0]/10 hover:border-[#e8352b]/40"
                    }`}
                  >
                    <div className="flex gap-4">
                      <div
                        className={`relative aspect-square w-[124px] shrink-0 overflow-hidden rounded-[12px] bg-[#f4ede0]/[0.06] ring-1 sm:w-[148px] ${
                          tone ? tone.ring : "ring-[#e8352b]/45"
                        }`}
                      >
                        {o.photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={o.photo} alt={o.name} decoding="async" className="h-full w-full object-cover object-[50%_28%]" />
                        ) : (
                          <span className="grid h-full w-full place-items-center font-serif text-4xl text-[#f4ede0]/80">{initials(o.name)}</span>
                        )}
                        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[12px] shadow-[inset_0_-28px_30px_-24px_rgba(11,22,48,0.7)]" />
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <p className="break-words font-serif text-[1.45rem] font-medium leading-[1.05] sm:text-[1.6rem]">{o.name}</p>
                        <span aria-hidden className={`my-2.5 h-px w-8 ${h?.tone === "silver" ? "bg-[#dfe5ef]/70" : "bg-[#e8352b]/70"}`} />
                        {o.role && <p className={`${KICKER} !tracking-[0.18em] leading-relaxed ${tone ? tone.num : GOLD}`}>{o.role}</p>}
                        {o.phone && (
                          <p className="mt-auto pt-3 font-mono text-[0.72rem] tracking-wide text-[#f4ede0]/65 tabular-nums">{fmtPhone(o.phone)}</p>
                        )}
                      </div>
                    </div>
                    {o.bio && <p className="mt-4 text-[0.86rem] leading-relaxed text-[#f4ede0]/75">{o.bio}</p>}

                    <div className="mt-auto pt-5">
                      {o.phone || o.email ? (
                        <>
                          <div className="grid grid-flow-col auto-cols-fr divide-x divide-[#f4ede0]/10 overflow-hidden rounded-full border border-[#f4ede0]/15">
                            {o.phone && (
                              <>
                                <Action href={`tel:+91${o.phone}`} label="Call" icon={<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />} />
                                <Action
                                  href={`https://wa.me/91${o.phone}`}
                                  external
                                  label="WhatsApp"
                                  icon={<path d="M3 21l1.6-4.6A8.5 8.5 0 1 1 8 19.6L3 21Z" />}
                                />
                              </>
                            )}
                            {o.email && (
                              <Action href={`mailto:${o.email}`} title={o.email} label="Email" icon={<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6 8.5 7 8.5-7" /></>} />
                            )}
                          </div>
                        </>
                      ) : (
                        <p className="font-serif italic text-[#f4ede0]/55">Contact details to follow</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              <Recs r={recs[t.team]} />
            </section>
          );
        })}
        {!shown.length && (
          <p className="pt-14 text-center font-serif text-xl italic text-[#f4ede0]/65">No owner matches &ldquo;{q}&rdquo;.</p>
        )}
      </div>
    </div>
  );
}

function Action({ href, label, icon, title, external }: { href: string; label: string; icon: ReactNode; title?: string; external?: boolean }) {
  return (
    <a
      href={href}
      title={title ?? label}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="inline-flex h-10 items-center justify-center gap-1.5 font-mono text-[0.62rem] uppercase tracking-[0.16em] text-[#f4ede0]/85 transition-colors hover:bg-[#e8352b] hover:text-[#0b1630]"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
        {icon}
      </svg>
      {label}
    </a>
  );
}

// Retained players (Nikhil, 10 Dec 2026: "a line above recommendations"), then recommendations (rule book 2.28-2.30):
// two per franchise, names the League has recorded; others still with the Committee.
function Recs({ r }: { r?: { confirmed: string[]; pending: number; retained?: string[] } }) {
  const confirmed = r?.confirmed ?? [];
  const pending = r?.pending ?? 0;
  const retained = r?.retained ?? [];
  const open = Math.max(0, 2 - confirmed.length);
  return (
    <dl className="mt-6 grid gap-y-2.5 sm:grid-cols-[auto_1fr] sm:gap-x-5">
      <Line label="Retained">
        {retained.length ? <Names names={retained} /> : <span className="font-serif text-lg italic text-[#f4ede0]/55">None recorded</span>}
      </Line>
      <Line label="Recommendations · 2 per franchise">
        {confirmed.length ? <Names names={confirmed} /> : <span className="font-serif text-lg italic text-[#f4ede0]/55">None yet</span>}
        {pending > 0 && <span className={`font-mono text-[0.66rem] uppercase tracking-[0.16em] ${GOLD}`}>{pending} with the Committee</span>}
        {open > 0 && confirmed.length > 0 && <span className="font-mono text-[0.66rem] uppercase tracking-[0.16em] text-[#f4ede0]/55">{open} open</span>}
      </Line>
    </dl>
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className={`${KICKER} !tracking-[0.22em] self-baseline pt-1 text-[#f4ede0]/60`}>{label}</dt>
      <dd className="flex flex-wrap items-baseline gap-x-3 gap-y-1">{children}</dd>
    </>
  );
}

function Names({ names }: { names: string[] }) {
  return (
    <span className="font-serif text-lg italic">
      {names.map((n, i) => (
        <span key={n}>
          {i > 0 && <span className={`mx-2 not-italic ${GOLD}`}>·</span>}
          {n}
        </span>
      ))}
    </span>
  );
}
