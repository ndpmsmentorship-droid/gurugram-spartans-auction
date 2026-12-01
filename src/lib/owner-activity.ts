import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { ownTeam } from "@/lib/auction/owner-team";

// Owners' portal activity (Nikhil, 1 Dec 2026), shown on /admin/owner-activity. Table: supabase/owner_activity.sql.
// Only franchise owners are logged (never the admin looking around). Logging must never break the page an owner
// is using, so every failure — including the table not existing yet — is swallowed.
export const ACTIVITY_KINDS = ["visit", "tab", "heartbeat", "download", "recommend", "withdraw", "xii_save", "library", "ai_chat", "login"] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];
// The browser sends a heartbeat this often while the portal is open and visible: active minutes = heartbeats × this.
export const HEARTBEAT_MIN = 2;

export async function logOwnerActivity(profile: { id: string; role: string } | null, kind: ActivityKind, detail?: string | null) {
  try {
    if (!profile || profile.role !== "owner") return;
    const team = await ownTeam(profile);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sb = createAdminClient() as any;
    await sb.from("owner_activity").insert({
      profile_id: profile.id,
      team_id: team?.id ?? null,
      team_name: team?.name ?? null,
      kind,
      detail: detail ? String(detail).slice(0, 200) : null,
    });
  } catch {
    /* never block the owner */
  }
}
