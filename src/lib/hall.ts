// The auction hall: the offline auction system running on the organiser's laptop (hall/ in the
// organiser's copy, http://localhost:4000). It owns auction night: every sale and every sealed
// tender happens there. The portal only reads from it, through the hall's /api/portal:
//   - each franchise's tender link (the blue "Secret bid" button, TenderButton.tsx)
//   - the players sold so far, laid over the portal's own squads (sold players show up as bought)
// Nothing is written to the portal's database. Sealed figures never leave the hall.
//
// Two ways in (18 Dec 2026):
//   - pushed (the live site): the hall sends its state to /api/hall/push on every change; it is kept in hall_live
//     and read from there. Nothing to set up on the night, no tunnel address, restarts don't matter.
//   - direct (a portal on the hall's own laptop): HALL_URL, or http://localhost:4000 in development.
// HALL_URL=off forces the pushed copy (to test it locally). HALL_SEASON: the season kept (default "live").

export type HallSale = { pid: string; name: string | null; cat: string | null; team: string; teamName: string | null; price: number; via: string; at: number };
export type HallTeam = { id: string; name: string; tender: string | null; local: string; count: number; spent: number; left: number; places: number;
  purse?: number; A?: number; B?: number; L?: number; u35?: number };
export type HallState = {
  season: string;
  via: "internet" | "wifi" | "laptop";
  teams: HallTeam[];
  sales: HallSale[];
  lot: { pid: string; name: string | null; cat?: string | null; phase: string; bid?: number | null; leader?: string | null; tender: boolean; tenderTeams: string[] } | null;
};

export const hallSeason = () => process.env.HALL_SEASON?.trim() || "live";

export function hallUrl(): string | null {
  const u = process.env.HALL_URL?.trim();
  if (u === "off") return null;
  if (u) return u.replace(/\/+$/, "");
  return process.env.NODE_ENV === "production" ? null : "http://localhost:4000";
}

// One read of the hall, shared by everyone asking within a second or two (every owner's poll).
let last: { at: number; data: HallState | null } | null = null;
let inflight: Promise<HallState | null> | null = null;
// The pushed copy counts only while the hall is on: it sends a heartbeat every 20 s, so a copy older than this is
// a hall that has been closed (the War Zone then shows no lot rather than a stale one).
const PUSH_FRESH_MS = 90_000;

async function readPushed(): Promise<HallState | null> {
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const sb = createAdminClient() as unknown as { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any
  const { data, error } = await sb.from("hall_live").select("state, updated_at").eq("id", 1).maybeSingle();
  if (error || !data) return null;
  const row = data as { state: HallState; updated_at: string };
  if (Date.now() - Date.parse(row.updated_at) > PUSH_FRESH_MS) return null;
  return row.state?.season === hallSeason() ? row.state : null;
}

export async function readHall(): Promise<HallState | null> {
  const base = hallUrl();
  if (!base) {
    // Pushed copy: shared for half a second by everyone asking at once (every owner polls).
    if (last && Date.now() - last.at < 500) return last.data;
    inflight ??= (async () => {
      try {
        const data = await readPushed();
        last = { at: Date.now(), data };
        return data;
      } catch {
        return last?.data ?? null;
      } finally {
        inflight = null;
      }
    })();
    return inflight;
  }
  if (last && Date.now() - last.at < 1500) return last.data;
  inflight ??= (async () => {
    try {
      const r = await fetch(`${base}/api/portal`, { cache: "no-store", signal: AbortSignal.timeout(2000) });
      const data = r.ok ? ((await r.json()) as HallState) : null;
      last = { at: Date.now(), data };
      return data;
    } catch {
      last = { at: Date.now(), data: null };   // hall not running: the portal carries on as before
      return null;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

// Names are matched loosely: case, spaces, dots and nicknames in brackets ignored.
export const nameKey = (n: string | null | undefined) => (n ?? "").toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z]/g, "");
