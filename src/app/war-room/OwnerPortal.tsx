"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import WarRoom from "./WarRoom";
import OwnerPlan, { type PlanTeam, type PoolPlayer } from "./OwnerPlan";
import LivePool from "./LivePool";
import AIChat from "./AIChat";
import OwnersCircle from "./OwnersCircle";
import SealedBid from "./SealedBid";
import type { CircleTeam, CircleRecs } from "@/lib/owners-directory";

// One page for the whole auction: plan the squad, watch the pool fill up, run
// auction night — so owners learn the War Room while they plan. All three
// stay mounted, so switching tabs never loses live state.
export type PortalTab = "plan" | "pool" | "spi" | "owners" | "live";
// short: the label on phones, where the tabs share the masthead's second row with the library button.
const TABS: { key: PortalTab; label: string; short: string }[] = [
  { key: "plan", label: "Plan", short: "Plan" },
  { key: "pool", label: "Live pool", short: "Pool" },
  { key: "spi", label: "SPI", short: "SPI" },
  { key: "owners", label: "Owners’ Circle", short: "Owners" },
  { key: "live", label: "War Zone", short: "War Zone" },
];

function ping(kind: "tab" | "heartbeat", tab: PortalTab) {
  fetch("/spartansscout/api/owner-activity", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, tab }), keepalive: true }).catch(() => {});
}

export default function OwnerPortal({
  tab: initial,
  warRoom,
  plan,
  circle,
  spiSrc,
}: {
  tab: PortalTab;
  warRoom: Omit<React.ComponentProps<typeof WarRoom>, "onSnapshot">;
  plan: { seasonId: string; profileId: string; team: PlanTeam; players: PoolPlayer[]; leagueName?: string };
  circle: { teams: CircleTeam[] | null; myTeam: string; logos: Record<string, string | null>; recs: CircleRecs };
  // playfulventures.co.in/spi with the owners' day pass (no name + mobile screen), Nikhil 13 Dec 2026
  spiSrc: string;
}) {
  const [tab, setTab] = useState<PortalTab>(initial);
  // The tabs live in the site masthead (Nav renders #owner-tabs-slot on owners' pages).
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => setSlot(document.getElementById("owner-tabs-slot")), []);
  const snapshot = useRef<(() => string) | null>(null);

  // Keep the address in step so a refresh or a shared link opens the same tab.
  useEffect(() => {
    const u = new URL(window.location.href);
    u.searchParams.set("tab", tab);
    window.history.replaceState(null, "", u);
  }, [tab]);

  // Owner activity for the league admin (/admin/owner-activity, Nikhil 1 Dec 2026): each tab switch, and a
  // heartbeat every 2 minutes while the portal is open and on screen (time spent). The first view is logged by
  // the page itself. The server ignores anyone who isn't a franchise owner. Tiny writes, no egress to speak of.
  const firstTab = useRef(true);
  const tabNow = useRef(tab);
  useEffect(() => {
    tabNow.current = tab;
    if (firstTab.current) { firstTab.current = false; return; }
    ping("tab", tab);
  }, [tab]);
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") ping("heartbeat", tabNow.current);
    }, 2 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <main className="flex-1">
      {slot &&
        createPortal(
          <nav className="flex w-full min-w-0 items-center gap-1 lg:w-auto" aria-label="Owners’ portal">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                aria-current={tab === t.key ? "page" : undefined}
                className={`flex-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[0.8rem] font-medium transition sm:px-4 sm:text-sm lg:flex-none ${tab === t.key ? "bg-white text-ink" : "text-white/65 hover:text-white"}`}
              >
                <span className="sm:hidden">{t.short}</span>
                <span className="hidden sm:inline">{t.label}</span>
                {t.key === "live" && <span className="ml-1.5 hidden rounded-full bg-gold-fill px-1.5 py-0.5 align-middle text-[0.6rem] font-semibold uppercase tracking-wide text-gold sm:inline">soon</span>}
              </button>
            ))}
            {/* Bright pink (Nikhil, 4 Dec 2026). The ball library, signed in with full access (/api/library → ndpms.in), and the SLL-2 rule
                book (Nikhil, 27 Nov 2026). The library shows a "Back to your Plan" button. */}
            <a href={`/spartansscout/api/library?tab=${tab}`} className="ml-1 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FF1F8E] px-3 py-1.5 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(255,31,142,.35)] transition hover:bg-[#E0127A] sm:px-3.5">
              <span aria-hidden>▶</span>
              <span className="hidden sm:inline">Ball Library</span>
              <span className="sr-only sm:hidden">Library</span>
            </a>
            <a
              href="https://playfulventures.co.in/rules"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden shrink-0 rounded-full px-3 py-1.5 text-sm text-white/65 hover:text-white sm:inline-flex"
            >
              Rules ↗
            </a>
          </nav>,
          slot,
        )}

      <div className="px-3 py-5 sm:px-6">
        <div hidden={tab !== "plan"}>
          <OwnerPlan {...plan} />
        </div>
        <div hidden={tab !== "pool"}>
          <LivePool />
        </div>
        <div hidden={tab !== "spi"}>
          {/* Loaded only once the tab is opened (heavy page). */}
          {tab === "spi" && (
            <div className="mx-auto max-w-[1320px]">
              <iframe src={spiSrc} title="SLL-2 Players Index" className="block h-[calc(100vh-150px)] min-h-[560px] w-full rounded-[14px] border border-line bg-white" />
              <p className="mt-2 text-right text-xs text-muted">
                <a href={spiSrc} target="_blank" rel="noopener noreferrer" className="underline">Open the SPI in a new tab ↗</a>
              </p>
            </div>
          )}
        </div>
        <div hidden={tab !== "owners"}>
          {/* Open to franchise owners since 10 Dec 2026 (page.tsx passes teams only to real owners and admins). */}
          <OwnersCircle {...circle} />
        </div>
        <div hidden={tab !== "live"}>
          {/* Work in progress for owners until auction night is ready (Nikhil, 25 Nov 2026); the league admin still sees it. */}
          {warRoom.canRecord ? (
            <>
              <p className="mx-auto mb-3 max-w-[1280px] rounded-[10px] border border-dashed border-gold-line bg-gold-fill px-3 py-2 text-[0.78rem] text-gold">
                Work in progress — owners see a &ldquo;coming soon&rdquo; page here; only the league admin sees the War Room.
              </p>
              <WarRoom {...warRoom} onSnapshot={(read) => (snapshot.current = read)} />
            </>
          ) : (
            <section className="mx-auto max-w-[640px] rounded-[18px] border border-line bg-surface p-6 text-center shadow-[var(--elev-sm)] sm:p-10">
              <p className="eyebrow">War Zone · coming soon</p>
              <h2 className="mt-2 font-display text-3xl font-bold uppercase leading-tight">Your auction-night console</h2>
              <p className="mx-auto mt-3 max-w-[46ch] text-sm text-muted">
                Purse, open slots, the player on the block and who can still afford him — live on auction night, Sat 19 Dec. We&rsquo;re still building it and will open it before the auction.
              </p>
              <p className="mx-auto mt-2 max-w-[46ch] text-sm text-muted">Until then, build your squad of 18 on the Plan tab and keep an eye on the Live pool.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => setTab("plan")} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">
                  Plan your squad
                </button>
                <button type="button" onClick={() => setTab("pool")} className="rounded-full border border-line px-5 py-2.5 text-sm font-medium">
                  Live pool
                </button>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* The sealed final figure (rule 12.3) comes up over any tab when this franchise is in the tender. */}
      {!warRoom.canRecord && <SealedBid />}

      <AIChat snapshot={() => snapshot.current?.() ?? ""} />
    </main>
  );
}
