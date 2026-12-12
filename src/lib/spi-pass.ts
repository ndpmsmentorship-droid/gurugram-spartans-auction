import "server-only";
import { createHmac } from "node:crypto";

// Day pass that lets the owners' portal open playfulventures.co.in/spi without the name + mobile screen
// (Nikhil, 13 Dec 2026). Same HMAC as playful-site src/lib/spi-pass.ts (shared Supabase service key, IST date).
export function spiPass(): string {
  const d = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
  return createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").update(`spi-owners:${d}`).digest("base64url").slice(0, 24);
}
