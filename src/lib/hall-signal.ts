// Instant signals for the hall link (19 Dec 2026). A Supabase Realtime broadcast reaches every open page in about a
// tenth of a second, faster than a database change event. The signal carries only a number, never any state:
// pages still fetch what they are allowed to see from the portal. Topics:
//   "hall-live"  event "tick"  the hall pushed a new state (owners' Secret bid button, bid page, War Zone)
//   "hall-queue" event "bid"   an owner sent a sealed figure (the hall collects it at once)
// If a signal is lost, the regular polls still catch up within a second or two.
export async function hallSignal(topic: "hall-live" | "hall-queue", event: string, payload: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return;
  try {
    await fetch(`${url}/realtime/v1/api/broadcast`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [{ topic, event, payload, private: false }] }),
      signal: AbortSignal.timeout(2000),
    });
  } catch {
    /* the polls are the safety net */
  }
}

// What a browser (or the hall) needs to listen: the public project address and the public anon key. Both are already
// in every page's own JavaScript; neither opens any table.
export function realtimeConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}
