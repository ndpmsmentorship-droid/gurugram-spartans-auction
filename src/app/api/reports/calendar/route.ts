import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// SLL-2 match calendar PDF for a quick share (Nikhil, 24 Dec 2026): ?team=<name> gives that team's one-page A4
// (their matches on top, every fixture below); no team gives all fixtures. Made by scripts/calendar-pdf.mts into
// owners-private/reports/calendar/<key>.pdf. Owners and admins only; a one-minute link.
export async function GET(req: Request) {
  const profile = await getCurrentProfile();
  if (!profile || (profile.role !== "owner" && profile.role !== "admin")) return new Response("Please sign in to the owners' portal.", { status: 401 });
  const team = new URL(req.url).searchParams.get("team")?.trim() ?? "";
  const key = team ? team.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : "all";
  const { data } = await createAdminClient().storage.from("owners-private")
    .createSignedUrl(`reports/calendar/${key}.pdf`, 60, { download: `${team || "SLL-2"} - SLL-2 match calendar.pdf` });
  if (!data?.signedUrl) return new Response("The calendar PDF isn't available yet.", { status: 404 });
  return Response.redirect(data.signedUrl, 302);
}
