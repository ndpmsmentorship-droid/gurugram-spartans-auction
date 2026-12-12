import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { emailToUsername } from "@/lib/owner-auth";
import { getAuctionSeasonId, OWNER_DIVISIONS } from "@/lib/auction/target";
import { HEARTBEAT_MIN } from "@/lib/owner-activity";

// Owners' portal activity, summarised for /admin/owner-activity and its Excel report (Nikhil, 1 Dec 2026).
export type ActEvent = { at: string; profile_id: string; team_name: string | null; kind: string; detail: string | null };
export type TeamActivity = {
  teamId: string;
  team: string;
  demo: boolean;
  owner: string | null; // display name of the login
  username: string | null;
  lastSignIn: string | null; // Supabase auth, works even before the log existed
  lastActive: string | null;
  days7: number; // distinct days active in the last 7
  min7: number;
  minAll: number;
  visits: number;
  tabs: { plan: number; pool: number; spi: number; live: number };
  downloads: number;
  recommends: number;
  withdraws: number;
  xii: number;
  ai: number;
  library: number;
  logins: number;
  perDay: Record<string, number>; // IST yyyy-mm-dd → active minutes (heartbeats) + 1 per other event
};

export const istDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export async function loadOwnerActivity(days = 30): Promise<{ teams: TeamActivity[]; events: ActEvent[]; tableMissing: boolean; now: number }> {
  const admin = createAdminClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = admin as any;
  const seasonId = await getAuctionSeasonId();
  const { data: teams } = await sb
    .from("teams")
    .select("id, name, division, owner_profile_id")
    .eq("season_id", seasonId ?? "")
    .in("division", OWNER_DIVISIONS)
    .order("name");
  const ids = ((teams ?? []) as { owner_profile_id: string | null }[]).map((t) => t.owner_profile_id).filter(Boolean) as string[];
  const { data: profs } = ids.length ? await sb.from("profiles").select("id, display_name").in("id", ids) : { data: [] };
  const name = new Map<string, string>(((profs ?? []) as { id: string; display_name: string }[]).map((p) => [p.id, p.display_name]));
  const auth = new Map<string, { email: string; last: string | null }>();
  for (let page = 1; page < 10; page++) {
    const { data } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    const users = data?.users ?? [];
    for (const u of users) auth.set(u.id, { email: u.email ?? "", last: u.last_sign_in_at ?? null });
    if (users.length < 200) break;
  }

  const since = new Date(Date.now() - days * 86400000).toISOString();
  const events: ActEvent[] = [];
  let tableMissing = false;
  for (let from = 0; from < 100000; from += 1000) {
    const { data, error } = await sb
      .from("owner_activity")
      .select("at, profile_id, team_name, kind, detail")
      .gte("at", since)
      .order("at", { ascending: false })
      .range(from, from + 999);
    if (error) { tableMissing = true; break; }
    events.push(...((data ?? []) as ActEvent[]));
    if (!data || data.length < 1000) break;
  }

  const weekAgo = Date.now() - 7 * 86400000;
  const out: TeamActivity[] = ((teams ?? []) as { id: string; name: string; division: string; owner_profile_id: string | null }[]).map((t) => {
    const mine = t.owner_profile_id ? events.filter((e) => e.profile_id === t.owner_profile_id) : [];
    const count = (k: string) => mine.filter((e) => e.kind === k).length;
    const perDay: Record<string, number> = {};
    for (const e of mine) perDay[istDay(e.at)] = (perDay[istDay(e.at)] ?? 0) + (e.kind === "heartbeat" ? HEARTBEAT_MIN : e.kind === "visit" ? 1 : 0);
    const week = mine.filter((e) => +new Date(e.at) >= weekAgo);
    const a = t.owner_profile_id ? auth.get(t.owner_profile_id) : undefined;
    const tabs = { plan: 0, pool: 0, spi: 0, live: 0 };
    for (const e of mine) if ((e.kind === "tab" || e.kind === "visit") && e.detail && e.detail in tabs) tabs[e.detail as keyof typeof tabs]++;
    return {
      teamId: t.id,
      team: t.name,
      demo: t.division === "Demo",
      owner: t.owner_profile_id ? (name.get(t.owner_profile_id) ?? null) : null,
      username: a ? emailToUsername(a.email) : null,
      lastSignIn: a?.last ?? null,
      lastActive: mine[0]?.at ?? null,
      days7: new Set(week.map((e) => istDay(e.at))).size,
      min7: week.filter((e) => e.kind === "heartbeat").length * HEARTBEAT_MIN,
      minAll: count("heartbeat") * HEARTBEAT_MIN,
      visits: count("visit"),
      tabs,
      downloads: count("download"),
      recommends: count("recommend"),
      withdraws: count("withdraw"),
      xii: count("xii_save"),
      ai: count("ai_chat"),
      library: count("library"),
      logins: count("login"),
      perDay,
    };
  });
  out.sort((x, y) => Number(x.demo) - Number(y.demo) || (y.lastActive ?? y.lastSignIn ?? "").localeCompare(x.lastActive ?? x.lastSignIn ?? "") || x.team.localeCompare(y.team));
  return { teams: out, events, tableMissing, now: Date.now() };
}

export const KIND_LABEL: Record<string, string> = {
  visit: "Opened the portal",
  tab: "Switched tab",
  heartbeat: "Active",
  download: "Downloaded the Live pool Excel",
  recommend: "Recommended",
  withdraw: "Withdrew recommendation",
  xii_save: "Saved their XII",
  library: "Opened the Ball Library",
  ai_chat: "Asked the AI assistant",
  login: "Signed in",
};
export const TAB_LABEL: Record<string, string> = { plan: "Plan", pool: "Live pool", live: "War Zone" };
