import "server-only";
import { loadLeagueKit, kitPhones } from "@/lib/team-kit";
import { kitWhatsApp } from "@/lib/kit-link";
import { loadKitSent } from "@/lib/kit-sent";

// Every squad player with their WhatsApp kit link and where they stand (sent / OK'd). Used by this app's
// /admin/kit-links and, through /api/kit-links, by the League admin on playfulventures.co.in (22 Dec 2026).
export type LinkRow = { reg: string; player: string; team: string; how: string; sizes: string; wa: string | null; ok: string | null; sent: { at: string; by: string } | null };

export async function kitLinkRows(): Promise<{ teams: string[]; rows: LinkRow[] }> {
  const [league, sent] = await Promise.all([loadLeagueKit(true), loadKitSent()]);
  const players = league.rows ?? [];
  const phones = await kitPhones(players.map((p) => p.reg));
  return {
    teams: league.teams.map((t) => t.team),
    rows: players.map((p) => ({
      reg: p.reg, player: p.player, team: p.team, how: p.how,
      sizes: `${p.tshirt || "–"} · ${p.sleeves} · ${p.lower || "–"}`,
      wa: phones[p.reg] ? kitWhatsApp(p.reg, p.player, p.team, phones[p.reg]) : null,
      ok: p.ok ?? null, sent: sent[p.reg] ?? null,
    })),
  };
}
