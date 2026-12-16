// Owner recommendations (rule book 2.29-2.30). Plain module: the Live pool (client) and the recommend
// route (server) both read it. playful-site keeps a copy in src/lib/recommend-rules.ts for /admin:
// change both together.

// The auction pool is locked (Nikhil, 17 Dec 2026): no new player, no new recommendation, no withdrawal. The League
// can still remove a player on /admin. Set in BOTH repos' recommend-rules.ts.
export const POOL_LOCKED = true;
export const POOL_LOCKED_ON = "17 December 2026";

// Each franchise may recommend up to two players (rule book 2.29, Nikhil 9 Dec 2026).
export const REC_LIMIT = 2;

// Franchises whose recommendations the League has closed (Nikhil, 9 Dec 2026): no new recommendation,
// whatever the count. Withdrawing one still works.
// Both renamed 15 Dec 2026 (were ACCI and Goan Monks).
export const RECS_CLOSED = ["ACCI Disruptors", "Goa Monks Cricket Club"];

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
export const sameTeam = (a: string | null | undefined, b: string | null | undefined) => !!a && !!b && key(a) === key(b);
export const recsClosed = (team: string | null | undefined) => RECS_CLOSED.some((t) => sameTeam(t, team));

// A recommended player whose fee is verified goes straight into the pool; if the recommendation is withdrawn and no
// other franchise still recommends him, he goes back to "recommendation required" (Nikhil, 11 Dec 2026). The move is
// marked in the registration's admin_note with this tag, so a withdrawal only undoes a move the recommendation made
// (never a player the League approved itself).
export const POOL_BY_REC = "Pool by recommendation";
export const byRec = (note: string | null | undefined) => (note ?? "").includes(POOL_BY_REC);
