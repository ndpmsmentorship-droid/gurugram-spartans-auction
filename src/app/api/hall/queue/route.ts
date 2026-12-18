import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

// The auction hall collects owners' secret-bid figures here (19 Dec 2026), about once a second while sealed bids run,
// and reports back what it did with each (taken, or why not). Hall only: HALL_PUSH_SECRET, like /api/hall/push.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Db = { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any

function authorised(req: Request) {
  const secret = process.env.HALL_PUSH_SECRET?.trim();
  if (!secret) return false;
  const a = Buffer.from(req.headers.get("authorization") ?? ""), b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Figures waiting for the hall, oldest first.
export async function GET(req: Request) {
  if (!authorised(req)) return Response.json({ error: "unauthorised" }, { status: 401 });
  const sb = createAdminClient() as unknown as Db;
  const { data, error } = await sb.from("hall_tender_queue").select("id, hall_team, type, amount, anyway, sent_at")
    .eq("status", "pending").order("id", { ascending: true }).limit(50);
  if (error) return Response.json({ error: "read failed" }, { status: 500 });
  // now: the portal's clock, so the hall can line its own up with it (the time each figure was sent is the portal's).
  return Response.json({ items: data ?? [], now: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}

// The hall's answers: [{ id, ok, message }].
export async function POST(req: Request) {
  if (!authorised(req)) return Response.json({ error: "unauthorised" }, { status: 401 });
  const body = await req.json().catch(() => null) as { results?: { id: number; ok: boolean; message?: string }[] } | null;
  const results = Array.isArray(body?.results) ? body!.results.slice(0, 50) : [];
  const sb = createAdminClient() as unknown as Db;
  const now = new Date().toISOString();
  for (const r of results) {
    if (!Number.isSafeInteger(r.id)) continue;
    await sb.from("hall_tender_queue").update({ status: r.ok ? "done" : "error", message: r.ok ? null : String(r.message ?? "").slice(0, 300), done_at: now })
      .eq("id", r.id).eq("status", "pending");
  }
  return Response.json({ ok: true });
}
