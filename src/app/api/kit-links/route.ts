import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { kitLinkRows } from "@/lib/kit-link-rows";
import { markKitSent } from "@/lib/kit-sent";

export const dynamic = "force-dynamic";

// The kit-link list for the League admin on playfulventures.co.in (Nikhil, 22 Dec 2026: "make it on the admin panel on
// playfulventures"). Server to server only: the caller sends the shared Supabase service key, as the league mailer does.
// It carries players' mobiles inside the WhatsApp links, so never call it from a browser.
function allowed(req: Request) {
  const want = Buffer.from(`Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY ?? "x"}`);
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  return !!process.env.SUPABASE_SERVICE_ROLE_KEY && got.length === want.length && timingSafeEqual(got, want);
}
const NO_STORE = { "cache-control": "no-store" };

export async function GET(req: Request) {
  if (!allowed(req)) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  return NextResponse.json(await kitLinkRows(), { headers: NO_STORE });
}

// { reg, by } marks a player as sent; { reg, undo: true } clears it.
export async function POST(req: Request) {
  if (!allowed(req)) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { reg?: string; by?: string; undo?: boolean };
  if (!b.reg || !/^[0-9a-f-]{36}$/i.test(b.reg)) return NextResponse.json({ error: "Bad player" }, { status: 400 });
  try {
    const at = await markKitSent(b.reg, b.undo ? null : String(b.by || "League admin").slice(0, 60));
    return NextResponse.json({ at }, { headers: NO_STORE });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
