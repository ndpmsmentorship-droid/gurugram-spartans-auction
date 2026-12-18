"use client";

import { useEffect, useState } from "react";
import { getHall, onHallChange, type HallView } from "@/lib/hall-client";

// The blue Secret bid button (Nikhil, 17 Dec 2026), in the portal's top bar next to the Ball Library and
// always there. It works only while the operator has a sealed tender open for this franchise: then it lights
// up and opens the franchise's own tender page in the auction hall. The rest of the time it is greyed out and
// a tap does nothing. The bid itself is made on the hall's page: the portal never sees a figure.
export default function TenderButton({ team }: { team: string }) {
  const [hall, setHall] = useState<HallView>(null);

  useEffect(() => {
    let alive = true;
    const pull = async () => {
      const h = await getHall(team).catch(() => null);
      if (alive) setHall(h);
    };
    void pull();
    const id = setInterval(pull, 3000);
    const offHall = onHallChange(() => void pull()); // the hall changed: fetch now
    return () => {
      alive = false;
      clearInterval(id);
      offHall();
    };
  }, [team]);

  // Instant: a read-only socket to the hall with this franchise's own link. The hall pushes its state the
  // moment the operator opens a tender, so the button lights up with no polling delay. It never sends anything.
  const url = hall?.tender?.url ?? null;
  const [live, setLive] = useState<boolean | null>(null);
  useEffect(() => {
    if (!url) return;
    let ws: WebSocket | null = null, dead = false, retry: ReturnType<typeof setTimeout> | undefined;
    const go = () => {
      try {
        const u = new URL(url);
        const token = u.pathname.split("/").pop() ?? "";
        ws = new WebSocket(`${u.protocol === "https:" ? "wss" : "ws"}://${u.host}/ws?t=${encodeURIComponent(token)}`);
        ws.onmessage = (m) => {
          try {
            const msg = JSON.parse(m.data);
            if (msg.kind === "state") { const td = msg.state?.tender; setLive(!!(td?.open && td.inTender)); }
          } catch { /* ignore */ }
        };
        ws.onclose = () => { setLive(null); if (!dead) retry = setTimeout(go, 600); };
      } catch { setLive(null); }
    };
    go();
    // A phone that slept drops the socket: reconnect the moment the page is looked at again.
    const wake = () => { if (!dead && (!ws || ws.readyState > 1)) { clearTimeout(retry); go(); } };
    const vis = () => { if (!document.hidden) wake(); };
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("focus", wake);
    window.addEventListener("online", wake);
    return () => { dead = true; clearTimeout(retry); ws?.close(); document.removeEventListener("visibilitychange", vis); window.removeEventListener("focus", wake); window.removeEventListener("online", wake); };
  }, [url]);

  const t = hall?.tender;
  const open = !!t?.url && (live ?? !!t?.open);
  // Looks like every other link in the bar while closed (18 Dec 2026: "the web page links should be uniform").
  // Only while the operator has a sealed tender open for this franchise does it turn white and bold, with a LIVE dot.
  const base = "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[0.8rem] transition sm:px-4 sm:text-sm";

  if (!open) {
    return (
      <span
        role="link"
        aria-disabled="true"
        title="Your secret (tender) bid link. It turns white the moment the operator opens a secret bid for your team."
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
      href={t!.url}
      target="_blank"
      rel="noopener"
      className={`${base} bg-white font-extrabold text-[#0b1630] shadow-[0_0_0_3px_rgba(255,255,255,.25),0_6px_18px_rgba(0,0,0,.35)] hover:bg-white/90`}
      aria-label={`Secret bid open now${t!.player ? ` for ${t!.player}` : ""}: place your sealed bid`}
      title={`Secret bid open${t!.player ? ` · ${t!.player}` : ""}: tap to place your sealed bid`}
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
