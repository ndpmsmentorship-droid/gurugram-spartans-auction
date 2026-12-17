"use client";

import RoleTags from "@/app/RoleTags";
import { POOL_LOCKED } from "@/lib/auction/recommend-rules";
import type { AgeBand, Category, PoolEntry } from "@/lib/auction/owner-pool";

// The small marks on every player in the owners' portal (Plan + Live pool), and the key that
// explains them at the foot of both pages (Nikhil, 25 Nov 2026). One shape per meaning:
// a seal = something the league has checked; a pill = a status or a fact about the player.

const SEAL =
  "M12 1.5l2.4 1.8 3-.2 1 2.8 2.6 1.6-.6 2.9 1.4 2.6-2 2.2-.2 3-2.9.7-1.8 2.4-2.9-.9-2.9.9-1.8-2.4-2.9-.7-.2-3-2-2.2 1.4-2.6-.6-2.9 2.6-1.6 1-2.8 3 .2z";

function Seal({ colour, label, title, size = 13 }: { colour: string; label?: string; title: string; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-[0.625rem] text-muted" title={title}>
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
        <path fill={colour} d={SEAL} />
        <path fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M7.5 12.3l3 3 6-6.3" />
      </svg>
      {label}
    </span>
  );
}

// Red seal: the league team checked his numbers on CricHeroes and entered them.
export function StatsSeal({ on }: { on: string | null }) {
  if (!on) return null;
  const d = new Date(on).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return <Seal colour="var(--red)" label={`CricHeroes · ${d}`} title="CricHeroes numbers checked and updated by the league team" />;
}

// Green seal: registration fee received and verified by the league's accounts team.
export function FeeSeal({ paid }: { paid: boolean }) {
  if (!paid) return null;
  return <Seal colour="var(--up)" label="Fee paid" title="Registration fee received and verified by the league" />;
}

const pill = "whitespace-nowrap rounded-full px-1.5 py-0.5 text-[0.625rem] font-semibold leading-none";

export function PaymentPending() {
  return (
    <span className={`${pill} border border-dashed border-red bg-[color-mix(in_srgb,var(--red)_8%,transparent)] text-red-deep`} title="Filled the form but hasn't paid the registration fee yet — not in the pool until he pays">
      ₹ Payment pending
    </span>
  );
}

// Age bracket only (SPI brackets, age on Sat 31 Jul 2027); never the exact age or date of birth.
export const AGE_COLOUR: Record<AgeBand, string> = { "Under 35": "#bc2423", "35–39": "#1d4ed8", "40+": "#15803d" };
export function AgeChip({ band }: { band: AgeBand | null }) {
  if (!band) return null;
  return (
    <span className={`${pill} text-white`} style={{ background: AGE_COLOUR[band] }} title="Age bracket on Sat 31 Jul 2027 (SLL-2 rules, Article 2)">
      {band}
    </span>
  );
}

export function OwnerChip({ team }: { team: string | null }) {
  if (!team) return null;
  return (
    <span className={`${pill} text-white`} style={{ background: "#7c3aed" }} title={`Franchise owner of ${team}. Owners play for their own team and are not in the auction.`}>
      Owner · {team}
    </span>
  );
}

export function RetainedChip({ team }: { team: string | null }) {
  if (!team) return null;
  return (
    <span className={`${pill} text-white`} style={{ background: "#0f766e" }} title={`Retained by ${team} before the auction. He plays for ${team} and is not in the auction.`}>
      Retained · {team}
    </span>
  );
}

// Category per the SLL-2 rules: Legend = 55+ on 31 Jul 2027 (SPI-rank Legends added once the pool is final); everyone
// else, under 35 included (9 Dec 2026), A or B by SPI rank in his age bracket once grading is published ("A/B · SPI pending" until then).
const CAT_STYLE: Record<Category, { bg: string; fg: string; label: string; title: string }> = {
  Legend: { bg: "var(--gold)", fg: "#fff", label: "Legend", title: "Legend: aged 55+ on 31 July 2027, or named by the League under rule 2.17(a) (batting average under 15.5, Legend bowling score under 60; list of 9 Dec 2026)" },
  A: { bg: "#14274e", fg: "#fff", label: "Category A", title: "Category A on the official auction list: the top 90 players by SPI, Legends left out" },
  B: { bg: "transparent", fg: "var(--ink)", label: "Category B", title: "Category B on the official auction list" },
  "A/B": { bg: "transparent", fg: "var(--muted)", label: "Category pending", title: "Not on the official category list yet" },
};
export function CategoryChip({ cat }: { cat: Category | null }) {
  if (!cat) return null;
  const c = CAT_STYLE[cat];
  return (
    <span className={`${pill} ${cat === "A/B" || cat === "B" ? "border border-line" : ""}`} style={{ background: c.bg, color: c.fg }} title={c.title}>
      {c.label}
    </span>
  );
}

export function TagChips({ tags }: { tags: string[] }) {
  if (!tags.length) return null;
  return (
    <>
      {tags.map((t) => (
        <span key={t} className={`${pill} bg-[color-mix(in_srgb,var(--gold)_16%,transparent)] uppercase tracking-wide text-gold`} title="CricHeroes player tag">
          {t}
        </span>
      ))}
    </>
  );
}

// Opens the player's own CricHeroes profile in a new tab (Nikhil, 25 Nov 2026). Shown wherever a
// player is listed; nothing when we hold no CricHeroes link for him.
export function CricHeroesLink({ href, compact = false }: { href: string | null; compact?: boolean }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      title="Open his CricHeroes profile in a new tab"
      aria-label="Open CricHeroes profile"
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-line bg-surface font-semibold text-ink/80 transition-colors hover:border-red hover:text-red ${compact ? "h-7 w-7 justify-center" : "px-2 py-0.5 text-[0.65rem]"}`}
    >
      <svg viewBox="0 0 24 24" width={compact ? 13 : 11} height={compact ? 13 : 11} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
      </svg>
      {!compact && "CricHeroes"}
    </a>
  );
}

// Every mark a player carries, in one row.
// `inPool`: the Live pool card already shows payment and fee in its stage pill, so skip those two there.
export function MarkRow({ p, showCategory = true, inPool = false }: { p: PoolEntry; showCategory?: boolean; inPool?: boolean }) {
  return (
    <span className="mt-1 flex flex-wrap items-center gap-1">
      {!inPool && p.status === "unpaid" && <PaymentPending />}
      <OwnerChip team={p.owner} />
      <RetainedChip team={p.retained} />
      <AgeChip band={p.ageBand} />
      {showCategory && <CategoryChip cat={p.cat} />}
      <RoleTags tags={p.roleTags} />
      <TagChips tags={p.tags} />
      {!inPool && <FeeSeal paid={p.feePaid} />}
      <StatsSeal on={p.checkedOn} />
    </span>
  );
}

// The key at the foot of the Plan and Live pool pages: three quiet columns — what the league has
// checked, who the player is, how he plays — each mark shown exactly as it appears on a player.
const KEY: { title: string; items: { mark: React.ReactNode; name: string; text: string }[] }[] = [
  {
    title: "Checked by the league",
    items: [
      { mark: <Seal colour="var(--red)" label="CricHeroes" title="" />, name: "Numbers verified", text: "CricHeroes figures checked and entered by the league, with the date." },
      { mark: <Seal colour="var(--up)" label="Fee paid" title="" />, name: "Fee paid", text: "Registration fee received and verified." },
...(POOL_LOCKED ? [] : [{ mark: <PaymentPending />, name: "Payment pending", text: "Form filled, fee not paid — not in the pool yet." }]),
    ],
  },
  {
    title: "Who he is",
    items: [
      {
        mark: (
          <span className="flex flex-wrap gap-1">
            <AgeChip band="Under 35" />
            <AgeChip band="35–39" />
            <AgeChip band="40+" />
          </span>
        ),
        name: "Age bracket",
        text: "Age on Sat 31 Jul 2027. Exact ages stay with the league.",
      },
      {
        mark: (
          <span className="flex flex-wrap gap-1">
            <CategoryChip cat="Legend" />
            <CategoryChip cat="A" />
            <CategoryChip cat="B" />
          </span>
        ),
        name: "Category",
        text: "As on the official auction list. Category A is the top 90 players by SPI, Legends left out; everyone else is B. Legends are 55+ on 31 July 2027 or named by the League.",
      },
      { mark: <OwnerChip team="Team" />, name: "Owner", text: "Plays for his own franchise; placed in its XII first." },
      { mark: <RetainedChip team="Team" />, name: "Retained", text: "Kept by his franchise before the auction; not up for bidding." },
    ],
  },
  {
    title: "How he plays",
    items: [
      {
        mark: <span className="flex"><span className="rounded-full px-1.5 py-0.5 text-[0.625rem] font-semibold leading-tight text-white" style={{ background: "#14274e" }}>Death bowler · #2 in top leagues</span></span>,
        name: "Role tag",
        text: "Top 10 this season in the top leagues at one job: new ball, opening spell, death overs, big wickets, middle order or finishing. Wicket-keeper is ranked in this pool on lifetime stumpings and catches behind per match. Information only: no effect on SPI, category or price. No tag does not mean weak; many players are not in these leagues.",
      },
      { mark: <TagChips tags={["Hard Hitter"]} />, name: "CricHeroes tag", text: "Hard Hitter, Accumulator, Economist, Spearhead and more." },
      {
        mark: (
          <span className="pointer-events-none">
            <CricHeroesLink href="https://cricheroes.com" />
          </span>
        ),
        name: "CricHeroes profile",
        text: "Opens his full CricHeroes profile in a new tab.",
      },
      {
        mark: <span className="whitespace-nowrap rounded-full bg-gold-fill px-1.5 py-0.5 text-[0.625rem] font-semibold leading-none text-gold">No data yet</span>,
        name: "No numbers yet",
        text: "Not in the sorted suggestions until his figures are in — search still finds him.",
      },
    ],
  },
];

export function MarkerKey() {
  return (
    <section className="mx-auto mt-10 w-full max-w-[1280px] rounded-[18px] border border-line bg-surface px-5 py-5 shadow-[var(--elev-sm)] sm:px-7 sm:py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line pb-3">
        <h3 className="font-display text-lg font-bold uppercase tracking-wide">What the marks mean</h3>
        <p className="text-[0.72rem] text-muted">Every mark below appears exactly like this on a player.</p>
      </div>
      <div className="mt-4 grid gap-6 lg:grid-cols-3 lg:gap-0 lg:divide-x lg:divide-line">
        {KEY.map((col, c) => (
          <div key={col.title} className={c === 0 ? "lg:pr-7" : c === KEY.length - 1 ? "lg:pl-7" : "lg:px-7"}>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-red">{col.title}</p>
            <dl className="mt-3 space-y-3.5">
              {col.items.map((it) => (
                <div key={it.name} className="grid grid-cols-[8.5rem_1fr] items-start gap-3">
                  <dt className="flex min-h-[1.25rem] items-center">{it.mark}</dt>
                  <dd className="min-w-0">
                    <p className="text-[0.8rem] font-semibold leading-tight text-ink">{it.name}</p>
                    <p className="mt-0.5 text-[0.72rem] leading-snug text-muted">{it.text}</p>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}
