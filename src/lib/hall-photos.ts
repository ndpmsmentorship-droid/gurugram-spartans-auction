import "server-only";
import SLL2_POOL from "@/lib/auction/sll2-pool.json";

// The big screen's own photos in the portal (19 Dec 2026), so owners see exactly the picture the room sees.
// The hall uploads them (hall/scripts/portal-photos.mjs) to the private bucket owners-private/hall-photos/<hall id>.jpg;
// here each one gets a short-lived signed link. A player the hall has no photo for keeps the portal's old one.
const SLL2 = (SLL2_POOL as { players: Record<string, { hid?: string }> }).players;

/** Registration id -> the hall's player id. */
export const hallIdOf = (reg: string | null | undefined) => (reg ? SLL2[reg]?.hid ?? null : null);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function hallPhotos(sb: any, regs: (string | null | undefined)[]): Promise<Map<string, string>> {
  const byPath = new Map<string, string>(); // storage path -> registration id
  for (const r of regs) {
    const hid = hallIdOf(r);
    if (r && hid) byPath.set(`hall-photos/${hid}.jpg`, r);
  }
  const out = new Map<string, string>();
  if (!byPath.size) return out;
  try {
    const { data } = await sb.storage.from("owners-private").createSignedUrls([...byPath.keys()], 6 * 60 * 60);
    for (const u of (data ?? []) as { path: string | null; signedUrl: string | null; error?: string | null }[]) {
      const reg = u.path ? byPath.get(u.path) : undefined;
      if (reg && u.signedUrl && !u.error) out.set(reg, u.signedUrl);
    }
  } catch {
    /* no hall photos: the portal's own photos stay */
  }
  return out;
}
