import { readHall } from "@/lib/hall";

// The big screen's steady address (19 Dec 2026): ndpms.in/spartansscout/bigscreen asks here where the hall's internet
// link is right now, then opens the big screen there. Only the link's origin is returned: the big screen itself still
// needs the screen key, which never passes through the portal, and each franchise's secret-bid path stays private.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const hall = await readHall();
  const link = hall?.teams?.map((t) => t.tender).find((u) => !!u && /^https:\/\/[a-z0-9-]+\.trycloudflare\.com\//.test(u));
  return Response.json({ origin: link ? new URL(link).origin : null }, { headers: { "Cache-Control": "no-store" } });
}
