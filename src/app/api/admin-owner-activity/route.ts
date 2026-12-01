import * as XLSX from "xlsx";
import { getCurrentProfile } from "@/lib/auth";
import { loadOwnerActivity, KIND_LABEL, TAB_LABEL } from "@/lib/owner-activity-report";

// Admin report: owners' portal activity as Excel — one summary sheet, one sheet of every event (last 30 days).
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ist = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "");

export async function GET() {
  const profile = await getCurrentProfile();
  if (profile?.role !== "admin") return Response.json({ error: "Admins only." }, { status: 403 });
  const { teams, events } = await loadOwnerActivity(30);
  const owners = new Map(teams.map((t) => [t.team, t.owner]));
  const summary = teams.map((t) => ({
    Team: t.team + (t.demo ? " (demo)" : ""),
    Login: t.username ?? "No login yet",
    "Last sign-in": ist(t.lastSignIn),
    "Last active": ist(t.lastActive),
    "Days active (7d)": t.days7,
    "Minutes (7d)": t.min7,
    "Minutes (30d)": t.minAll,
    "Portal opens": t.visits,
    "Plan views": t.tabs.plan,
    "Live pool views": t.tabs.pool,
    "War Zone views": t.tabs.live,
    "Excel downloads": t.downloads,
    Recommendations: t.recommends,
    "XII saves": t.xii,
    "AI questions": t.ai,
    "Ball Library": t.library,
    "Sign-ins": t.logins,
  }));
  const log = events
    .filter((e) => e.kind !== "heartbeat")
    .map((e) => ({ When: ist(e.at), Team: e.team_name ?? "", Owner: owners.get(e.team_name ?? "") ?? "", Activity: KIND_LABEL[e.kind] ?? e.kind, Detail: e.kind === "visit" || e.kind === "tab" ? (TAB_LABEL[e.detail ?? ""] ?? e.detail ?? "") : (e.detail ?? "") }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), "Summary");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(log.length ? log : [{ When: "", Team: "", Owner: "", Activity: "No activity yet", Detail: "" }]), "Activity log");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
  const stamp = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="SLL-2 Owner activity ${stamp}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
