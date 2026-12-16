import { getCurrentProfile } from "@/lib/auth";
import { privateFile } from "@/lib/owners-private";
import { createAdminClient } from "@/lib/supabase/admin";
import { ownTeam } from "@/lib/auction/owner-team";
import { DEMO_DIVISION } from "@/lib/auction/target";
import { logOwnerActivity } from "@/lib/owner-activity";
import { POOL_BY_REC, POOL_LOCKED, POOL_LOCKED_ON, REC_LIMIT, byRec, recsClosed, sameTeam } from "@/lib/auction/recommend-rules";

// An owner recommends (or withdraws a recommendation for) a player whose corporate profiling asked for a
// franchise owner's recommendation (Nikhil, 23 Nov 2026). One per team per player; the league admin sees
// them on playfulventures.co.in/admin and still decides. Table: playful-site supabase/registration_v8.sql.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  const profile = await getCurrentProfile();
  const team = await ownTeam(profile);
  if (!profile || !team) return Response.json({ error: "Only a franchise owner can recommend a player." }, { status: 403 });
  // The demo login looks around; it never sends the league a real recommendation.
  if (team.division === DEMO_DIVISION) return Response.json({ error: "This is the demo login — recommendations are switched off here." }, { status: 403 });
  if (POOL_LOCKED)
    return Response.json({ error: `The auction pool was locked on ${POOL_LOCKED_ON}. Recommendations can no longer be made or withdrawn.` }, { status: 409 });
  const body = (await req.json().catch(() => null)) as { id?: string; on?: boolean; note?: string } | null;
  const id = String(body?.id ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "Unknown player." }, { status: 400 });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = createAdminClient() as any;
  if (body?.on === false) {
    const { error } = await sb.from("owner_recommendations").delete().eq("registration_id", id).eq("team_id", team.id);
    if (error) return Response.json({ error: "Couldn't withdraw it. Please try again." }, { status: 500 });
    await logOwnerActivity(profile, "withdraw", await regName(sb, id));
    // Back out of the pool if a recommendation put him there and no other franchise still recommends him.
    const back = await backToReview(sb, id);
    return Response.json({ ok: true, on: false, back });
  }
  // The League closed some franchises' recommendations outright (Nikhil, 9 Dec 2026).
  if (recsClosed(team.name))
    return Response.json({ error: `Recommendations are closed for ${team.name} by the League. You can still withdraw one you made.` }, { status: 409 });
  const { data: reg } = await sb.from("registrations").select("status, fee_status, admin_note").eq("id", id).maybeSingle();
  if (reg?.status !== "under_review") return Response.json({ error: "This player doesn't need a recommendation." }, { status: 409 });
  // Only a player whose registration fee is verified can be recommended (Nikhil, 15 Dec 2026; rule book 2.28).
  if (reg.fee_status !== "verified")
    return Response.json({ error: "His registration fee isn't verified yet. You can recommend him once it is." }, { status: 409 });
  // Up to two per franchise (rule book 2.29, Nikhil 9 Dec 2026), counting the players it recommended AND any player it
  // retained who still needs a recommendation (Nikhil, 9 Dec): withdraw one to pick another.
  const used = await recommendationsUsed(sb, team, id);
  if (used.length >= REC_LIMIT) {
    return Response.json(
      { error: `Each franchise can recommend two players, and ${team.name} has used both: ${used.join(" and ")}. Withdraw one of them first.` },
      { status: 409 },
    );
  }
  const note = String(body?.note ?? "").trim().slice(0, 300) || null;
  const { error } = await sb
    .from("owner_recommendations")
    .upsert({ registration_id: id, team_id: team.id, team_name: team.name, profile_id: profile.id, note }, { onConflict: "registration_id,team_id" });
  if (error) return Response.json({ error: "Couldn't save the recommendation. Please try again." }, { status: 500 });
  await logOwnerActivity(profile, "recommend", await regName(sb, id));
  // Fee verified: straight into the auction pool (Nikhil, 11 Dec 2026). No mail; the League can still change it on /admin.
  let pool = false;
  if (reg.fee_status === "verified") {
    const tag = `${POOL_BY_REC}: ${team.name}, ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}`;
    const now = new Date().toISOString();
    const { error: e2 } = await sb
      .from("registrations")
      .update({ status: "approved", admin_note: reg.admin_note ? `${reg.admin_note} · ${tag}` : tag, reviewed_at: now, updated_at: now })
      .eq("id", id)
      .eq("status", "under_review");
    pool = !e2;
  }
  return Response.json({ ok: true, on: true, pool });
}

// Undo a recommendation's move into the pool once nobody recommends the player any more.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function backToReview(sb: any, id: string): Promise<boolean> {
  const { count } = await sb.from("owner_recommendations").select("id", { count: "exact", head: true }).eq("registration_id", id);
  if (count) return false;
  const { data: r } = await sb.from("registrations").select("status, admin_note").eq("id", id).maybeSingle();
  if (r?.status !== "approved" || !byRec(r.admin_note)) return false;
  const note = String(r.admin_note).split(" · ").filter((x: string) => !x.startsWith(POOL_BY_REC)).join(" · ").trim() || null;
  const now = new Date().toISOString();
  const { error } = await sb.from("registrations").update({ status: "under_review", admin_note: note, reviewed_at: now, updated_at: now }).eq("id", id).eq("status", "approved");
  return !error;
}

// What counts against a franchise's two (leaving out `except`, the player being recommended now): every player it
// recommended, plus every player it retained (owners-private/retentions.json) whose registration still sits in
// "recommendation required" or whom the League counts as its recommended retention (the team's "recommended" list,
// rule book 2.30; Lucknow Strikers = Hitesh Yadav, Nikhil 9 Dec 2026), unless already one of its recommendations.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function recommendationsUsed(sb: any, team: { id: string; name: string }, except: string): Promise<string[]> {
  const { data: held } = await sb.from("owner_recommendations").select("registration_id").eq("team_id", team.id).neq("registration_id", except);
  const recIds = new Set<string>(((held ?? []) as { registration_id: string }[]).map((h) => h.registration_id));
  let retained: string[] = [];
  let named: string[] = [];
  try {
    const f = await privateFile(sb, "retentions.json");
    const j = f ? (JSON.parse(await f.text()) as Record<string, { retained?: string[]; recommended?: string[] }>) : {};
    const mine = Object.entries(j).find(([t]) => sameTeam(t, team.name))?.[1];
    retained = mine?.retained ?? [];
    named = mine?.recommended ?? [];
  } catch {}
  const extra: string[] = [];
  if (retained.length || named.length) {
    const { data: rs } = await sb
      .from("registrations")
      .select("id, full_name, status, master_id")
      .eq("season", "SDLL-S2")
      .in("master_id", [...new Set([...retained, ...named])]);
    for (const r of (rs ?? []) as { id: string; full_name: string; status: string; master_id: string }[])
      if (r.id !== except && !recIds.has(r.id) && (named.includes(r.master_id) || (r.status === "under_review" && retained.includes(r.master_id))))
        extra.push(`${r.full_name} (retained)`);
  }
  const names = await Promise.all([...recIds].map((rid) => regName(sb, rid)));
  return [...names.map((n) => n ?? "a player"), ...extra];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function regName(sb: any, id: string): Promise<string | null> {
  const { data } = await sb.from("registrations").select("full_name").eq("id", id).maybeSingle();
  return data?.full_name ?? null;
}
