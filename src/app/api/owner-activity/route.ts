import { getCurrentProfile } from "@/lib/auth";
import { logOwnerActivity } from "@/lib/owner-activity";

// The owners' portal reports tab switches and a heartbeat while it's open (OwnerPortal.tsx). Owners only.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TABS = new Set(["squad", "kit", "calendar", "unsold", "plan", "pool", "spi", "owners", "live", "rivals"]);

export async function POST(req: Request) {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "owner") return new Response(null, { status: 204 });
  const b = (await req.json().catch(() => null)) as { kind?: string; tab?: string } | null;
  const tab = TABS.has(String(b?.tab)) ? String(b?.tab) : null;
  if (b?.kind === "tab" || b?.kind === "heartbeat") await logOwnerActivity(profile, b.kind, tab);
  return new Response(null, { status: 204 });
}
