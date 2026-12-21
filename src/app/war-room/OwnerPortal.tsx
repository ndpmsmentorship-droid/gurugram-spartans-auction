"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import WarRoom from "./WarRoom";
import OwnerPlan, { type PlanTeam, type PoolPlayer } from "./OwnerPlan";
import LivePool from "./LivePool";
import AIChat from "./AIChat";
import OwnersCircle from "./OwnersCircle";
import UnsoldPlayers from "./UnsoldPlayers";
import RivalTeams from "./RivalTeams";
import MySquad from "./MySquad";
import TeamKit from "./TeamKit";
import MatchCalendar from "./MatchCalendar";
import type { CircleTeam, CircleRecs } from "@/lib/owners-directory";

// One page for the whole auction: plan the squad, watch the pool fill up, run
// auction night — so owners learn the War Room while they plan. All three
// stay mounted, so switching tabs never loses live state.
export type PortalTab = "squad" | "kit" | "calendar" | "unsold" | "plan" | "pool" | "spi" | "owners" | "live" | "rivals";
// short: the label on phones, where the tabs share the masthead's second row with the library button.
// Hidden after the auction (Nikhil, 21 Dec 2026): Plan and War Zone. Still mounted, so nothing else changes; a link to
// either opens My squad. Take a key out of HIDDEN to bring its tab back.
// Final pool hidden too (21 Dec 2026): the Unsold tab replaces it.
const HIDDEN = new Set<PortalTab>(["plan", "live", "pool"]);
const ALL_TABS: { key: PortalTab; label: string; short: string }[] = [
  { key: "squad", label: "My squad", short: "Squad" },
  { key: "kit", label: "Team kit", short: "Kit" },
  { key: "calendar", label: "Calendar", short: "Calendar" },
  { key: "unsold", label: "Unsold players", short: "Unsold" },
  { key: "plan", label: "Plan", short: "Plan" },
  { key: "pool", label: "Final pool", short: "Pool" },
  { key: "spi", label: "SPI", short: "SPI" },
  { key: "owners", label: "Owners’ Circle", short: "Owners" },
  { key: "live", label: "War Zone", short: "War Zone" },
  { key: "rivals", label: "Rivals", short: "Rivals" },
];
const TABS = ALL_TABS.filter((t) => !HIDDEN.has(t.key));

function ping(kind: "tab" | "heartbeat", tab: PortalTab) {
  fetch("/spartansscout/api/owner-activity", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, tab }), keepalive: true }).catch(() => {});
}

export default function OwnerPortal({
  tab: initial,
  warRoom,
  plan,
  circle,
  squad,
  kit,
  calendar,
  unsold,
  changes,
  spiSrc,
}: {
  tab: PortalTab;
  warRoom: Omit<React.ComponentProps<typeof WarRoom>, "onSnapshot">;
  plan: { seasonId: string; profileId: string; team: PlanTeam; players: PoolPlayer[]; leagueName?: string };
  circle: { teams: CircleTeam[] | null; myTeam: string; logos: Record<string, string | null>; recs: CircleRecs };
  squad: React.ComponentProps<typeof MySquad>;
  // Team kit (21 Dec 2026): null for a login that is not a franchise or admin.
  kit: React.ComponentProps<typeof TeamKit> | null;
  // Match calendar (21 Dec 2026).
  calendar: React.ComponentProps<typeof MatchCalendar> | null;
  unsold: React.ComponentProps<typeof UnsoldPlayers>["players"];
  changes: React.ComponentProps<typeof RivalTeams>["changes"];
  // playfulventures.co.in/spi with the owners' day pass (no name + mobile screen), Nikhil 13 Dec 2026
  spiSrc: string;
}) {
  const [tab, setTab] = useState<PortalTab>(HIDDEN.has(initial) ? "squad" : initial);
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
          <nav className="flex w-full min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] lg:w-auto [&::-webkit-scrollbar]:hidden" aria-label="Owners’ portal">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                aria-current={tab === t.key ? "page" : undefined}
                className={`flex-1 shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[0.8rem] font-medium transition sm:px-4 sm:text-sm lg:flex-none ${tab === t.key ? "bg-white text-ink" : "text-white/65 hover:text-white"}`}
              >
                <span className="xl:hidden">{t.short}</span>
                <span className="hidden xl:inline">{t.label}</span>
              </button>
            ))}
            {/* Bright pink (Nikhil, 4 Dec 2026). The ball library, signed in with full access (/api/library → ndpms.in), and the SLL-2 rule
                book (Nikhil, 27 Nov 2026). The library shows a "Back to your Plan" button. */}
            {/* Secret bid button removed after the auction (Nikhil, 21 Dec 2026). */}
            <a href={`/spartansscout/api/library?tab=${tab}`} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[0.8rem] font-medium text-white/65 transition hover:text-white sm:px-4 sm:text-sm">
              <span aria-hidden>▶</span>
              <span className="hidden sm:inline">Ball Library</span>
              <span className="sr-only sm:hidden">Library</span>
            </a>
            <a
              href="https://playfulventures.co.in/rules"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden shrink-0 rounded-full px-3 py-1.5 text-sm text-white/65 hover:text-white 2xl:inline-flex"
            >
              Rules ↗
            </a>
          </nav>,
          slot,
        )}

      <div className="px-3 py-5 sm:px-6">
        <div hidden={tab !== "squad"}>
          <MySquad {...squad} />
        </div>
        <div hidden={tab !== "kit"}>
          {kit ? <TeamKit {...kit} /> : <p className="mx-auto max-w-[900px] py-16 text-center text-muted">The team kit list is for franchise owners.</p>}
        </div>
        <div hidden={tab !== "calendar"}>
          {calendar ? <MatchCalendar {...calendar} /> : <p className="mx-auto max-w-[900px] py-16 text-center text-muted">The match calendar is coming soon.</p>}
        </div>
        <div hidden={tab !== "unsold"}>
          <UnsoldPlayers players={unsold} />
        </div>
        <div hidden={tab !== "plan"}>
          <OwnerPlan {...plan} />
        </div>
        <div hidden={tab !== "pool"}>
          {/* Hidden after the auction (21 Dec 2026); mounted only if opened, so it never polls. */}
          {tab === "pool" && <LivePool />}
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
          {/* Open to franchise owners for auction night (18 Dec 2026): each owner sees his own franchise. */}
          <WarRoom {...warRoom} onSnapshot={(read) => (snapshot.current = read)} />
        </div>
        <div hidden={tab !== "rivals"}>
          {/* Every franchise's buys as they happen (19 Dec 2026). Mounted only while open: it polls the hall. */}
          {tab === "rivals" && <RivalTeams teams={warRoom.teams} players={warRoom.players} myTeamId={warRoom.myTeamId} changes={changes} />}
        </div>
      </div>

      {/* Sealed-bid overlay removed after the auction (21 Dec 2026). */}

      <AIChat snapshot={() => snapshot.current?.() ?? ""} />
    </main>
  );
}
