import * as XLSX from "xlsx";
import { getCurrentProfile } from "@/lib/auth";
import { loadOwnerPool, type PoolEntry } from "@/lib/auction/owner-pool";
import { ownTeam } from "@/lib/auction/owner-team";
import { logOwnerActivity } from "@/lib/owner-activity";
import { POOL_LOCKED } from "@/lib/auction/recommend-rules";

// Live pool as an Excel file for owners (Nikhil, 1 Dec 2026): everything the Live pool shows, never phone or
// email (loadOwnerPool doesn't hand those out at all). Photos are left out (their links expire within the hour)
// so this costs no storage egress. Which teams recommended a player stays on the league admin: count only.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const STAGE: Record<PoolEntry["status"], string> = {
  pool: "In the pool",
  fee_pending: "Fee pending",
  profiling_pending: "Profiling pending",
  new: "New",
  unpaid: "Payment pending",
  rejected: "Rejected",
};
const ORDER: PoolEntry["status"][] = ["pool", "fee_pending", "profiling_pending", "new", "unpaid", "rejected"];
const n = (v: number | null | undefined) => (v == null ? "" : v);
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" }) : "");

export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile) return Response.json({ error: "Please sign in." }, { status: 401 });
  const team = await ownTeam(profile);
  const pool = await loadOwnerPool({ teamId: team?.id ?? null, photos: false });
  if (!pool) return Response.json({ error: "Couldn't load the pool." }, { status: 500 });

  const rows = pool
    .slice()
    .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || a.name.localeCompare(b.name))
    .map((p) => ({
      Name: p.name,
      // Final pool (17 Dec 2026): in the auction, or already with a team. The registration stages are over.
      ...(POOL_LOCKED
        ? { Status: p.owner ? "Franchise owner" : p.retained ? "Retained" : "In the auction" }
        : {
            Stage: STAGE[p.status],
            "Fee verified": p.status === "pool" || p.status === "profiling_pending" || p.feePaid ? "Yes" : "No",
            "Needs recommendation": p.recommend ? "Yes" : "",
            "Owners recommending": p.recommend ? p.recBy.length : "",
            "You recommended": p.recommend ? (p.mine ? "Yes" : "No") : "",
          }),
      "New / returning": p.returning ? "Returning" : "New",
      "Season 1 team": p.lastTeam ?? "",
      Role: p.role,
      Keeper: p.keeper ? "Yes" : "",
      Category: p.cat ?? "",
      "Age bracket (31 Jul 2027)": p.ageBand ?? "",
      "Franchise owner of": p.owner ?? "",
      "Retained by": p.retained ?? "",
      Designation: p.designation ?? "",
      Company: p.employer ?? "",
      Matches: n(p.stats?.m),
      Runs: n(p.stats?.runs),
      "Bat avg": p.stats?.avg == null ? "" : Math.round(p.stats.avg * 10) / 10,
      "Strike rate": p.stats?.sr == null ? "" : Math.round(p.stats.sr * 10) / 10,
      "Highest score": p.stats?.hs && /^\d{1,3}\*?$/.test(p.stats.hs.trim()) && p.stats.hs.trim() !== "0" ? p.stats.hs.trim() : "",
      Wickets: n(p.stats?.wk),
      Economy: p.stats?.econ == null ? "" : Math.round(p.stats.econ * 100) / 100,
      "Best bowling": p.stats?.best ?? "",
      Catches: n(p.stats?.ct),
      Stumpings: n(p.stats?.stp),
      "Role tags": p.roleTags.map((t) => `${t.label} #${t.rank} ${t.where ?? "in top leagues"} (${t.fig})`).join("; "),
      "Player tags": p.tags.join(", "),
      "CricHeroes profile": p.chLink ?? "",
      "Stats checked on": day(p.checkedOn),
      Registered: day(p.at),
    }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = Object.keys(rows[0] ?? { Name: "" }).map((k) => ({ wch: Math.min(40, Math.max(k.length + 2, ...rows.map((r) => String((r as Record<string, unknown>)[k] ?? "").length + 1))) }));
  ws["!autofilter"] = { ref: ws["!ref"] ?? "A1" };
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, POOL_LOCKED ? "Final pool" : "Live pool");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;

  await logOwnerActivity(profile, "download", `${rows.length} players`);
  const stamp = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="SLL-2 ${POOL_LOCKED ? "Final" : "Live"} pool ${stamp}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
