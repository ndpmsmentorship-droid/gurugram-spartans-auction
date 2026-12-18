import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { hallSeason, type HallState } from "@/lib/hall";
import { hallSignal, realtimeConfig } from "@/lib/hall-signal";

// The auction hall pushes its live state here on every change (hall/server.mjs, data/portal-push.json), 18 Dec 2026.
// Saved in hall_live (one row; supabase/hall_live.sql) and announced through hall_live_tick, so every owner's War Zone
// fetches it at once. The hall never needs to be reachable from the internet, and nothing changes when it restarts.
// Only the hall knows HALL_PUSH_SECRET. Only the live season is kept (a practice run never reaches the owners).
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export async function POST(req: Request) {
  const secret = process.env.HALL_PUSH_SECRET?.trim();
  if (!secret) return Response.json({ error: "not set up" }, { status: 503 });
  const auth = req.headers.get("authorization") ?? "";
  if (!same(auth, `Bearer ${secret}`)) return Response.json({ error: "unauthorised" }, { status: 401 });

  const text = await req.text();
  if (text.length > 1_000_000) return Response.json({ error: "too large" }, { status: 413 });
  let state: HallState & { pushedAt?: number };
  try {
    state = JSON.parse(text);
  } catch {
    return Response.json({ error: "bad json" }, { status: 400 });
  }
  if (typeof state?.season !== "string" || !Array.isArray(state.teams) || !Array.isArray(state.sales)) {
    return Response.json({ error: "bad state" }, { status: 400 });
  }
  if (state.season !== hallSeason()) return Response.json({ ok: true, ignored: `season ${state.season}` });

  const sb = createAdminClient() as unknown as { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any
  const now = new Date().toISOString();
  const seq = Number.isSafeInteger(state.pushedAt) ? state.pushedAt! : Date.now();
  const { error } = await sb.from("hall_live").upsert({ id: 1, state, seq, updated_at: now });
  if (error) return Response.json({ error: "save failed" }, { status: 500 });
  // Tell every open page at once (19 Dec 2026): the broadcast is the fast path, the tick row the steady one.
  await Promise.all([sb.from("hall_live_tick").upsert({ id: 1, seq, updated_at: now }), hallSignal("hall-live", "tick", { seq })]);
  // The hall listens for owners' figures with this (public) address and key, so it collects them the moment they land.
  return Response.json({ ok: true, rt: realtimeConfig() });
}
