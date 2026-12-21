import "server-only";
import { loadSchedule } from "@/lib/schedule/data";
import { privateFile } from "@/lib/owners-private";
import { createAdminClient } from "@/lib/supabase/admin";

// Match calendar on the owners' portal (Nikhil, 21 Dec 2026). Fixtures come from the `fixtures` table (the
// schedule generator, /admin). The team pairings show to owners only once the League switches them on:
// owners-private/calendar.json = { "published": true }. Until then owners see the real dates, slots and venue with
// "after the draw" in place of teams (the stored fixtures of 21 Dec were an old draft); an admin sees the draft.
export type CalFixture = {
  no: number; date: string; slot: string; stage: "group" | "semi" | "third" | "final"; group: string | null;
  home: { id: string | null; name: string; logo: string | null }; away: { id: string | null; name: string; logo: string | null };
  venue: string; status: string; result: string | null;
};
export type MatchCalendar = { fixtures: CalFixture[]; published: boolean; venue: string };

export async function loadMatchCalendar(isAdmin: boolean): Promise<MatchCalendar> {
  const [{ teams, fixtures, config }, file] = await Promise.all([
    loadSchedule(),
    privateFile(createAdminClient(), "calendar.json").catch(() => null),
  ]);
  let published = false;
  try { published = !!(file && JSON.parse(await file.text()).published); } catch { /* not switched on */ }
  const show = published || isAdmin;
  const team = new Map(teams.map((t) => [t.id, t]));
  const side = (id: string | null, label: string | null) => {
    const t = id ? team.get(id) : null;
    if (!show) return { id: null, name: "", logo: null };
    return t ? { id: t.id, name: t.name, logo: t.logoUrl ?? null } : { id: null, name: label ?? "To be confirmed", logo: null };
  };
  return {
    published,
    venue: config.venue,
    fixtures: fixtures.map((f) => ({
      no: f.match_no, date: f.match_date, slot: f.slot, stage: f.stage as CalFixture["stage"], group: f.group_name,
      home: side(f.home_team_id, f.home_label), away: side(f.away_team_id, f.away_label),
      venue: f.venue ?? config.venue, status: f.status, result: show ? f.result_note ?? null : null,
    })),
  };
}
