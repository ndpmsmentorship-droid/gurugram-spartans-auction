import { getCurrentProfile } from "@/lib/auth";
import { pdf } from "@/lib/report-pdf";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// SLL-2 match calendar PDF for a quick share (Nikhil, 24 Dec 2026): ?team=<name> gives that team's one-page A4
// (their matches on top, every fixture below); no team gives all fixtures. Made by scripts/calendar-pdf.mts into
// owners-private/reports/calendar/<key>.pdf. Owners and admins only. Sent from this address, never as a
// storage link (Nikhil, 25 Dec: the shared link showed Supabase).
export async function GET(req: Request) {
  const profile = await getCurrentProfile();
  if (!profile || (profile.role !== "owner" && profile.role !== "admin")) return new Response("Please sign in to the owners' portal.", { status: 401 });
  const team = new URL(req.url).searchParams.get("team")?.trim() ?? "";
  const key = team ? team.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : "all";
  return pdf(`reports/calendar/${key}.pdf`, `${team || "SLL-2"} - SLL-2 match calendar.pdf`, "The calendar PDF isn't available yet.");
}
