import { loadLeagueKit, kitPhones } from "@/lib/team-kit";
import { kitWhatsApp } from "@/lib/kit-link";
import { loadKitSent } from "@/lib/kit-sent";
import KitLinks, { type LinkRow } from "./KitLinks";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kit links" };

// Kit links on WhatsApp (Nikhil, 21 Dec 2026): every squad player with a WhatsApp button that opens the sender's own
// WhatsApp with a ready message and the player's own kit link (/kit/<reg>/<token>). Admins only (admin/layout.tsx).
export default async function KitLinksPage() {
  const [league, sent] = await Promise.all([loadLeagueKit(true), loadKitSent()]);
  const players = league.rows ?? [];
  const phones = await kitPhones(players.map((p) => p.reg));
  const rows: LinkRow[] = players.map((p) => ({
    reg: p.reg, player: p.player, team: p.team, how: p.how,
    sizes: `${p.tshirt || "–"} · ${p.sleeves} · ${p.lower || "–"}`,
    wa: phones[p.reg] ? kitWhatsApp(p.reg, p.player, p.team, phones[p.reg]) : null,
    ok: p.ok ?? null, sent: sent[p.reg] ?? null,
  }));
  return <KitLinks rows={rows} teams={league.teams.map((t) => t.team)} />;
}
