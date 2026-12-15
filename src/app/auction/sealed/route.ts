import { getAuctionSeasonId } from "@/lib/auction/target";
import { publicView, readTender } from "@/lib/auction/sealed";

// The secret tender for the big screen and the pad. Public like the board: it says who has sent a figure,
// never the figure, until the auctioneer reveals them all.
export const dynamic = "force-dynamic";

export async function GET() {
  const season = await getAuctionSeasonId();
  if (!season) return Response.json({ live: false, tender: null });
  try {
    const { live, tender } = await readTender(season);
    return Response.json({ live, tender: tender ? publicView(tender) : null }, { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ error: "Couldn't read the tender." }, { status: 503 });
  }
}
