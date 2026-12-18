"use client";

import { useEffect, useState } from "react";
import { onHallChange } from "@/lib/hall-client";

// The Secret bid button in the portal's top bar (19 Dec 2026). Owners only: it is not shown to anyone else.
// Grey like every other link while nothing is open; the moment the operator opens sealed bids for this owner's
// franchise it turns white and bold with a LIVE dot and opens the secret-bid page, which runs through the portal
// itself (/api/hall/tender), so it works on any network: Wi-Fi or mobile data.
type Tender = { owner?: boolean; admin?: boolean; state: { tender: { open: boolean; closed: boolean; inTender: boolean; mine: number | null } | null; lot: { name: string } | null } | null };

// team: the team shown in the War Zone. An owner always bids for their own team (the portal checks); an admin
// (19 Dec 2026) bids for the team they are looking at, so the organiser can run and test it without an owner's login.
export default function TenderButton({ team }: { team?: string }) {
  const q = team ? `?team=${encodeURIComponent(team)}` : "";
  const [t, setT] = useState<Tender | null>(null);

  useEffect(() => {
    let alive = true, busy = false, again = false;
    const pull = async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      if (busy) { again = true; return; } // a change came in mid-request: ask once more straight after
      busy = true;
      try {
        const r = await fetch(`/spartansscout/api/hall/tender${q}`, { cache: "no-store" });
        const j = (await r.json()) as Tender;
        if (alive) setT(j);
      } catch { /* keep the last answer */ } finally {
        busy = false;
        if (again && alive) { again = false; void pull(); }
      }
    };
    void pull();
    const id = setInterval(pull, 2000);
    const offHall = onHallChange(() => void pull()); // the hall changed: ask now
    const wake = () => void pull();
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    return () => { alive = false; clearInterval(id); offHall(); document.removeEventListener("visibilitychange", wake); window.removeEventListener("focus", wake); };
  }, [q]);

  if (t?.owner === false) return null; // admins and everyone else: no button
  const td = t?.state?.tender;
  const open = !!(td?.inTender && td.open && !td.closed);
  const player = t?.state?.lot?.name ?? null;
  const base = "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[0.8rem] transition sm:px-4 sm:text-sm";

  if (!open) {
    return (
      <span
        role="link"
        aria-disabled="true"
        title="Your secret bid. It turns white the moment the operator opens sealed bids for your team."
        className={`${base} cursor-not-allowed select-none font-medium text-white/65`}
      >
        <SealIcon />
        <span className="hidden sm:inline">Secret bid</span>
        <span className="sr-only sm:hidden">Secret bid (closed)</span>
      </span>
    );
  }
  return (
    <a
      href={`/spartansscout/hall-tender/bid.html${q}`}
      target="_blank"
      rel="noopener"
      className={`${base} bg-white font-extrabold text-[#0b1630] shadow-[0_0_0_3px_rgba(255,255,255,.25),0_6px_18px_rgba(0,0,0,.35)] hover:bg-white/90`}
      aria-label={`Secret bid open now${player ? ` for ${player}` : ""}: place your sealed bid`}
      title={`Secret bid open${player ? ` · ${player}` : ""}: tap to place ${t?.admin ? "this team's" : "your"} sealed bid${t?.admin ? " (entered as admin)" : ""}`}
    >
      <SealIcon />
      <span className="hidden uppercase tracking-wide sm:inline">Secret bid</span>
      <span className="inline-flex items-center gap-1 rounded-full bg-[#c9251d] px-1.5 py-0.5 text-[0.6rem] font-bold uppercase tracking-wide text-white">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75 motion-reduce:animate-none" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
        </span>
        Live
      </span>
    </a>
  );
}

// A sealed envelope with a wax seal: the bid nobody else sees.
function SealIcon() {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2.5" y="5" width="19" height="14" rx="2" />
      <path d="M3 6.5l9 6.5 9-6.5" />
      <circle cx="12" cy="14.2" r="3.1" fill="currentColor" stroke="none" />
    </svg>
  );
}
