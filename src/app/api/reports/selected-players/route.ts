import { getCurrentProfile } from "@/lib/auth";
import { pdf } from "@/lib/report-pdf";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// SLL-2 Selected Players Report (Nikhil, 21 Dec 2026): the PDF made by playful-site scripts/selected-players-report.py,
// uploaded to owners-private/reports/sll2-selected-players.pdf. Franchise owners and admins only, sent from this address
// (no storage link: Nikhil, 25 Dec).
// Names, categories, ages, roles and figures only: no phone numbers or emails in it.
export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile || (profile.role !== "owner" && profile.role !== "admin")) return new Response("Please sign in to the owners' portal.", { status: 401 });
  return pdf("reports/sll2-selected-players.pdf", "SLL-2 Selected Players Report.pdf", "The report isn't available yet.");
}
