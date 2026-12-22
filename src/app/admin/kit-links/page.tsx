import { kitLinkRows } from "@/lib/kit-link-rows";
import KitLinks from "./KitLinks";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kit links" };

// Kit links on WhatsApp (Nikhil, 21 Dec 2026): every squad player with a WhatsApp button that opens the sender's own
// WhatsApp with a ready message and the player's own kit link (/kit/<reg>/<token>). Admins only (admin/layout.tsx).
// The same list is on the League admin at playfulventures.co.in/admin/kit-links, through /api/kit-links.
export default async function KitLinksPage() {
  const { teams, rows } = await kitLinkRows();
  return <KitLinks rows={rows} teams={teams} />;
}
