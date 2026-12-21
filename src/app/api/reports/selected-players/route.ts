import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// SLL-2 Selected Players Report (Nikhil, 21 Dec 2026): the PDF made by playful-site scripts/selected-players-report.py,
// uploaded to owners-private/reports/sll2-selected-players.pdf. Franchise owners and admins only; a one-minute link.
// Names, categories, ages, roles and figures only: no phone numbers or emails in it.
export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile || (profile.role !== "owner" && profile.role !== "admin")) return new Response("Please sign in to the owners' portal.", { status: 401 });
  const { data } = await createAdminClient().storage.from("owners-private")
    .createSignedUrl("reports/sll2-selected-players.pdf", 60, { download: "SLL-2 Selected Players Report.pdf" });
  if (!data?.signedUrl) return new Response("The report isn't available yet.", { status: 404 });
  return Response.redirect(data.signedUrl, 302);
}
