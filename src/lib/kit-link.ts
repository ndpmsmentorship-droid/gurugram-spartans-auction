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

// The WhatsApp chat link with the ready message (Nikhil, 21 Dec 2026). Opens on whoever's phone taps it (Nikhil or
// his team member), so the message names the League office, not a person.
export function kitWhatsApp(reg: string, player: string, team: string, phone10: string) {
  const first = player.split(" ")[0];
  const text = `Hi ${first}, this is the SLL League office. Please check your Season 2 kit for ${team}: the name on your jersey, your number and your sizes. If all is right, just tap OK on this page: ${kitLink(reg)}`;
  return `https://wa.me/91${phone10}?text=${encodeURIComponent(text)}`;
}
