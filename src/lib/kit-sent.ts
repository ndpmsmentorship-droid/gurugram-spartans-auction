import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { privateFile } from "@/lib/owners-private";

// Who has been sent their kit link on WhatsApp (Nikhil, 21 Dec 2026), so Nikhil and his team member never send the
// same player twice. owners-private/kit-whatsapp-sent.json = { <reg>: { at, by } }. No phone numbers here.
export type KitSent = Record<string, { at: string; by: string }>;
const FILE = "kit-whatsapp-sent.json";

export async function loadKitSent(): Promise<KitSent> {
  const f = await privateFile(createAdminClient(), FILE).catch(() => null);
  if (!f) return {};
  try { return JSON.parse(await f.text()); } catch { return {}; }
}

// by = null clears the mark.
export async function markKitSent(reg: string, by: string | null): Promise<string> {
  const all = await loadKitSent();
  const at = new Date().toISOString();
  if (by === null) delete all[reg];
  else all[reg] ??= { at, by };
  const sb = createAdminClient() as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  const { error } = await sb.storage.from("owners-private").upload(FILE, JSON.stringify(all), { upsert: true, contentType: "application/json", cacheControl: "0" });
  if (error) throw new Error(error.message);
  return all[reg]?.at ?? at;
}
