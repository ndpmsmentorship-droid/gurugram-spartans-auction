"use client";

import { useEffect, useRef, useState } from "react";
import WarRoom from "./WarRoom";
import OwnerPlan, { type PlanTeam, type PoolPlayer } from "./OwnerPlan";
import LivePool from "./LivePool";
import AIChat from "./AIChat";
import OwnersCircle from "./OwnersCircle";
import type { CircleTeam, CircleRecs } from "@/lib/owners-directory";

// One page for the whole auction: plan the squad, watch the pool fill up, run
// auction night — so owners learn the War Room while they plan. All three
// stay mounted, so switching tabs never loses live state.
export type PortalTab = "plan" | "pool" | "owners" | "live";
const TABS: { key: PortalTab; label: string }[] = [
  { key: "plan", label: "Plan" },
  { key: "pool", label: "Live pool" },
  { key: "owners", label: "Owners’ Circle" },
  { key: "live", label: "War Zone" },
];

function ping(kind: "tab" | "heartbeat", tab: PortalTab) {
  fetch("/spartansscout/api/owner-activity", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, tab }), keepalive: true }).catch(() => {});
}

export default function OwnerPortal({
  tab: initial,
  warRoom,
  plan,
  circle,
}: {
  tab: PortalTab;
  warRoom: Omit<React.ComponentProps<typeof WarRoom>, "onSnapshot">;
  plan: { seasonId: string; profileId: string; team: PlanTeam; players: PoolPlayer[]; leagueName?: string };
  circle: { teams: CircleTeam[] | null; myTeam: string; logos: Record<string, string | null>; recs: CircleRecs };
}) {
  const [tab, setTab] = useState<PortalTab>(initial);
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
      <nav className="sticky top-16 z-20 border-b border-line bg-background/95 backdrop-blur" aria-label="Owners’ portal">
        <div className="mx-auto flex max-w-[1280px] gap-1 px-3 py-2 sm:px-6">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              aria-current={tab === t.key ? "page" : undefined}
              className={`flex-1 rounded-full px-3 py-2 text-sm font-medium sm:flex-none sm:px-5 ${tab === t.key ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
            >
              {t.label}
              {(t.key === "live" || t.key === "owners") && <span className="ml-1.5 rounded-full bg-gold-fill px-1.5 py-0.5 align-middle text-[0.6rem] font-semibold uppercase tracking-wide text-gold">soon</span>}
            </button>
          ))}
          {/* Bright pink (Nikhil, 4 Dec 2026). The ball library, signed in with full access (/api/library → ndpms.in), and the SLL-2 rule
              book (Nikhil, 27 Nov 2026). The library shows a "Back to your Plan" button. */}
          <span className="ml-auto flex shrink-0 items-center gap-1 self-center">
            <a href={`/spartansscout/api/library?tab=${tab}`} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FF1F8E] px-3 py-2 sm:px-3.5 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(255,31,142,.35)] transition hover:bg-[#E0127A]">
              <span aria-hidden>▶</span>
              <span className="hidden sm:inline">Ball Library</span>
              <span className="sr-only sm:hidden">Library</span>
            </a>
            <a
              href="https://playfulventures.co.in/rules"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden rounded-full px-3 py-2 text-sm text-muted hover:text-ink sm:inline-flex"
            >
              Rules ↗
            </a>
          </span>
        </div>
      </nav>

      <div className="px-3 py-5 sm:px-6">
        <div hidden={tab !== "plan"}>
          <OwnerPlan {...plan} />
        </div>
        <div hidden={tab !== "pool"}>
          <LivePool />
        </div>
        <div hidden={tab !== "owners"}>
          {/* Work in progress for owners (Nikhil, 4 Dec 2026); only the league admin sees the directory. */}
          {warRoom.canRecord ? (
            <>
              <p className="mx-auto mb-3 max-w-[1280px] rounded-[10px] border border-dashed border-gold-line bg-gold-fill px-3 py-2 text-[0.78rem] text-gold">
                Work in progress — owners see a &ldquo;coming soon&rdquo; page here; only the league admin sees the Owners&rsquo; Circle.
              </p>
              <OwnersCircle {...circle} />
            </>
          ) : (
            <section className="mx-auto max-w-[640px] rounded-[18px] border border-line bg-surface p-6 text-center shadow-[var(--elev-sm)] sm:p-10">
              <p className="eyebrow">Owners&rsquo; Circle · coming soon</p>
              <h2 className="mt-2 font-display text-3xl font-bold uppercase leading-tight">Meet your fellow owners</h2>
              <p className="mx-auto mt-3 max-w-[46ch] text-sm text-muted">
                Every franchise owner&rsquo;s introduction and how to reach them. We&rsquo;re still putting it together and will open it soon.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => setTab("plan")} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">
                  Plan your squad
                </button>
              </div>
            </section>
          )}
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

      <AIChat snapshot={() => snapshot.current?.() ?? ""} />
    </main>
  );
}
