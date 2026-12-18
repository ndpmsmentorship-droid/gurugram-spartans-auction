import Image from "next/image";
import { SHOW_SPONSORS, SEASON2_SPONSORS, PRESENTED_BY, logoSize, type Sponsor } from "./sponsors";
import crest from "./brand/crest.png";
import playfulWhite from "./brand/playful-ventures-white.png";

// The bar under the masthead on every page: presenter on the left; on the right
// the league crest with the season and the auction date (Nikhil, 25 Nov 2026: replaced the running
// partner-logo marquee — PARTNERS in sponsors.ts is kept for other pages).
// The strip below it carries the Season 2 headline sponsors with their roles (15 Dec 2026).
// 18 Dec 2026: the bar takes the masthead's navy ("keep these two header the same color"), so the
// presenter's logo is the white cut and the type is light.
function Lockup({ s, dark }: { s: Sponsor; dark?: boolean }) {
  const logo = dark && s === PRESENTED_BY ? playfulWhite : s.logo;
  return (
    <div className="flex shrink-0 items-center gap-2.5">
      <span className={`label-mono hidden text-right leading-tight sm:block ${dark ? "!text-white/50" : ""}`}>
        {s.role.split(" ").map((w) => (
          <span key={w} className="block">
            {w}
          </span>
        ))}
      </span>
      <Image
        src={logo}
        alt={`${s.name} — ${s.role}`}
        style={logoSize(logo, 3400, 40)}
        sizes="120px"
      />
    </div>
  );
}

export default function SponsorBar() {
  return (
    <div className="band border-b border-white/10">
      <div className="relative mx-auto flex h-14 max-w-[1400px] items-center gap-4 px-4 sm:gap-6 sm:px-7">
        {/* League name in the middle of the bar (Nikhil, 25 Nov 2026); laptop widths only — phones have no room. */}
        <p className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center lg:block">
          <span className="block font-display text-[1.1rem] font-bold uppercase leading-none tracking-[0.05em] xl:text-[1.35rem] xl:tracking-[0.06em] text-white">Shanti Devi Legend’s League</span>
          <span className="mt-1 block font-mono text-[0.58rem] uppercase tracking-[0.3em] text-[#ff5a4f]">Legends never retire</span>
        </p>
        <Lockup s={PRESENTED_BY} dark />
        <div className="ml-auto flex min-w-0 items-center gap-3">
          <Image src={crest} alt="Shanti Devi Legend’s League crest" className="h-10 w-auto shrink-0" sizes="40px" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-display text-[0.95rem] font-bold uppercase tracking-wide text-white">Season 2</span>
            <span className="hidden font-mono text-[0.6rem] uppercase tracking-[0.16em] text-white/60 sm:block">Auction Sat 19 Dec · <b className="text-[#ff5a4f]">Match 01 Sat 23 Jan</b></span>
            <span className="block font-mono text-[0.6rem] uppercase tracking-[0.16em] text-white/60 sm:hidden">Match 01 · 23 Jan</span>
          </span>
        </div>
      </div>
      {SHOW_SPONSORS && (
      <div className="flex h-12 items-center justify-center gap-5 sm:gap-9 border-t border-line bg-white px-4">
        {SEASON2_SPONSORS.map((s) => (
          <span key={s.name} className="flex shrink-0 items-center gap-2.5">
            <span className="hidden font-mono text-[0.58rem] uppercase tracking-[0.16em] text-[#0b1630]/70 sm:block">{s.role}</span>
            <Image src={s.logo} alt={`${s.name} — ${s.role}`} style={logoSize(s.logo, 2900, 42)} sizes="120px" />
          </span>
        ))}
      </div>
      )}
    </div>
  );
}
