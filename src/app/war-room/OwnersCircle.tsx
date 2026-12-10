"use client";

import { useMemo, useState } from "react";
import type { CircleTeam, CircleRecs } from "@/lib/owners-directory";

// Owners' Circle tab: who owns each SLL-2 franchise, what they do, and how to reach them.
// Data comes from the server only for real owners and admins (see src/lib/owners-directory.ts).
// No retentions here by design (Nikhil, 4 Dec 2026). Each franchise's recommendations ARE shown (Nikhil, 10 Dec 2026).

const fmtPhone = (p: string) => `+91 ${p.slice(0, 5)} ${p.slice(5)}`;
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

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
  const shown = useMemo(() => {
    if (!teams) return [];
    // your own franchise first, then the deck order
    const ordered = [...teams].sort((a, b) => (b.team === myTeam ? 1 : 0) - (a.team === myTeam ? 1 : 0));
    const s = q.trim().toLowerCase();
    if (!s) return ordered;
    return ordered
      .map((t) =>
        t.team.toLowerCase().includes(s) ? t : { ...t, owners: t.owners.filter((o) => `${o.name} ${o.bio}`.toLowerCase().includes(s)) }
      )
      .filter((t) => t.owners.length);
  }, [teams, myTeam, q]);

  if (!teams) {
    return (
      <section className="mx-auto max-w-[640px] rounded-[18px] border border-line bg-surface p-6 text-center shadow-[var(--elev-sm)] sm:p-10">
        <p className="eyebrow">Owners&rsquo; Circle</p>
        <h2 className="mt-2 font-display text-3xl font-bold uppercase leading-tight">For franchise owners only</h2>
        <p className="mx-auto mt-3 max-w-[46ch] text-sm text-muted">
          Each owner&rsquo;s introduction and contact details open when you sign in with your own team&rsquo;s login.
        </p>
      </section>
    );
  }

  const total = teams.reduce((n, t) => n + t.owners.length, 0);
  return (
    <div className="mx-auto max-w-[1280px]">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">SLL Season 2 · Owners&rsquo; Circle</p>
          <h2 className="mt-1 font-display text-3xl font-bold uppercase leading-tight">Meet your fellow owners</h2>
          <p className="mt-1 max-w-[62ch] text-sm text-muted">
            {total} owners across {teams.length} franchises. Call, WhatsApp or email anyone here — for owners only, so please
            keep these details within the league.
          </p>
        </div>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search a name, team or company"
          aria-label="Search owners"
          className="w-full rounded-full border border-line bg-surface px-4 py-2 text-sm sm:w-72"
        />
      </header>

      <nav className="mt-4 flex flex-wrap gap-1.5" aria-label="Franchises">
        {shown.map((t) => (
          <a key={t.slug} href={`#oc-${t.slug}`} className="rounded-full border border-line px-3 py-1 text-xs font-medium hover:border-ink">
            {t.team}
          </a>
        ))}
      </nav>

      <div className="mt-5 grid gap-5">
        {shown.map((t) => {
          const logo = logos[t.team];
          const mine = t.team === myTeam;
          return (
            <section key={t.slug} id={`oc-${t.slug}`} className={`scroll-mt-32 rounded-[18px] border bg-surface p-4 shadow-[var(--elev-sm)] sm:p-5 ${mine ? "border-ink" : "border-line"}`}>
              <div className="flex items-center gap-3">
                {logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logo} alt="" className="h-11 w-11 shrink-0 object-contain" />
                ) : (
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-chip text-sm font-bold">{initials(t.team)}</span>
                )}
                <h3 className="font-display text-xl font-bold uppercase leading-tight">{t.team}</h3>
                {mine && <span className="rounded-full bg-ink px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-white">Your team</span>}
                {t.chip && <span className="rounded-full bg-gold-fill px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-gold">{t.chip}</span>}
              </div>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {t.owners.map((o) => (
                  // Card = intro on top, contact buttons pinned to the bottom, so every button in a row of cards
                  // lines up whatever the bio length (Nikhil, 4 Dec 2026). One height, centred labels.
                  <li key={o.name} className="flex h-full flex-col rounded-[14px] border border-line p-3">
                    <div className="flex gap-3">
                      {o.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={o.photo} alt={o.name} loading="lazy" className="h-16 w-16 shrink-0 rounded-full object-cover" />
                      ) : (
                        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-chip font-bold">{initials(o.name)}</span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold leading-tight">{o.name}</p>
                        {o.role && <p className="text-[0.68rem] font-semibold uppercase tracking-wide text-muted">{o.role}</p>}
                        {o.bio && <p className="mt-1 text-[0.8rem] leading-snug text-muted">{o.bio}</p>}
                      </div>
                    </div>
                    <div className="mt-auto grid grid-cols-2 gap-2 pt-3 text-[0.78rem]">
                      {o.phone && (
                        <>
                          <a href={`tel:+91${o.phone}`} className="inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-line px-2 font-medium leading-none tabular-nums hover:border-ink sm:px-3">
                            <span aria-hidden className="hidden sm:inline">☎</span>
                            {fmtPhone(o.phone)}
                          </a>
                          <a href={`https://wa.me/91${o.phone}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center justify-center rounded-full bg-[#25D366] px-3 font-semibold leading-none text-white hover:brightness-95">
                            WhatsApp
                          </a>
                        </>
                      )}
                      {o.email && (
                        <a href={`mailto:${o.email}`} title={o.email} className="col-span-2 inline-flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-full border border-line px-3 leading-none hover:border-ink">
                          <span aria-hidden>✉</span>
                          <span className="truncate">{o.email}</span>
                        </a>
                      )}
                      {!o.phone && !o.email && <span className="col-span-2 text-muted">Contact coming soon</span>}
                    </div>
                  </li>
                ))}
              </ul>
              <Recs r={recs[t.team]} />
            </section>
          );
        })}
        {!shown.length && <p className="text-sm text-muted">No owner matches &ldquo;{q}&rdquo;.</p>}
      </div>
    </div>
  );
}

// Recommendations (rule book 2.28-2.30): two per franchise. Names the League has recorded; others still with the Committee.
function Recs({ r }: { r?: { confirmed: string[]; pending: number } }) {
  const confirmed = r?.confirmed ?? [];
  const pending = r?.pending ?? 0;
  const open = Math.max(0, 2 - confirmed.length);
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-[0.8rem]">
      <span className="text-[0.68rem] font-semibold uppercase tracking-wide text-muted">Recommendations · 2 per franchise</span>
      {confirmed.map((n) => (
        <span key={n} className="rounded-full bg-gold-fill px-2.5 py-0.5 font-semibold text-gold">{n}</span>
      ))}
      {!confirmed.length && <span className="text-muted">None yet</span>}
      {pending > 0 && <span className="rounded-full border border-dashed border-line px-2.5 py-0.5 text-muted">{pending} with the Committee</span>}
      {open > 0 && confirmed.length > 0 && <span className="text-muted">{open} open</span>}
    </div>
  );
}
