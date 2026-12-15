"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { SealedPublic } from "@/lib/auction/sealed-rules";

export type SealedReply = { live: boolean; tender: SealedPublic | null; me?: string; left?: number; size?: number; mine?: number | null; error?: string };

/**
 * Follows the secret tender. Any change to auction_lot (realtime) makes it look at once; the timer is the safety
 * net for a dropped socket: quick while a tender is open, slow when nothing is on the block.
 * `offset` = server clock minus this device's clock, so every countdown ends together.
 */
export function useSealed(url: string) {
  const [data, setData] = useState<SealedReply | null>(null);
  const [offset, setOffset] = useState(0);
  const [offline, setOffline] = useState(false);
  const look = useRef<() => void>(() => {});

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let seq = 0;
    const tick = async () => {
      clearTimeout(timer);
      const mine = ++seq;
      let next = 5000;
      try {
        const sent = Date.now();
        const r = await fetch(url, { cache: "no-store" });
        const j = (await r.json()) as SealedReply;
        if (stop || mine !== seq) return;
        if (!r.ok || j.error) throw new Error(j.error);
        setOffline(false);
        setData(j);
        if (j.tender) setOffset(j.tender.now - (sent + Date.now()) / 2);
        next = j.tender ? 1500 : j.live ? 4000 : 20000;
      } catch {
        if (stop || mine !== seq) return;
        setOffline(true);
        next = 2500;
      }
      // a phone in a pocket doesn't need to ask
      timer = setTimeout(tick, document.visibilityState === "visible" ? next : 20000);
    };
    look.current = tick;
    void tick();
    const wake = () => document.visibilityState === "visible" && void tick();
    document.addEventListener("visibilitychange", wake);
    let off: (() => void) | undefined;
    try {
      const sb = createClient();
      const ch = sb.channel(`sealed-${Math.random().toString(36).slice(2)}`).on("postgres_changes", { event: "*", schema: "public", table: "auction_lot" }, () => void tick()).subscribe();
      off = () => void sb.removeChannel(ch);
    } catch {
      // no realtime (local preview): the timer carries it
    }
    return () => {
      stop = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
      off?.();
    };
  }, [url]);

  return { data, offset, offline, refresh: useCallback(() => look.current(), []) };
}

/** Server time, ticking, while `on`. */
export function useClock(on: boolean, offset: number, every = 200) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!on) return;
    const t = () => setNow(Date.now() + offset);
    t();
    const id = setInterval(t, every);
    return () => clearInterval(id);
  }, [on, offset, every]);
  return now;
}
