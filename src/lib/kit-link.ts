import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Each player's own kit link (Nikhil, 21 Dec 2026): sent from Nikhil's WhatsApp, opens the player's sizes with an
// OK button, no sign-in. The token is an HMAC of the registration id, so a link can't be guessed from another one.
export const KIT_LINK_BASE = "https://www.cricvideos.in/spartansscout/kit";
export const kitToken = (reg: string) =>
  createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").update(`kit-player:${reg}`).digest("base64url").slice(0, 16);
export const kitLink = (reg: string) => `${KIT_LINK_BASE}/${reg}/${kitToken(reg)}`;
export function kitTokenOk(reg: string, tok: string) {
  const a = Buffer.from(kitToken(reg)), b = Buffer.from(String(tok));
  return a.length === b.length && timingSafeEqual(a, b);
}
