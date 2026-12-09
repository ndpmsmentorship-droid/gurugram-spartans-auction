import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { ownTeam } from "@/lib/auction/owner-team";
import { DEMO_DIVISION } from "@/lib/auction/target";
import { logOwnerActivity } from "@/lib/owner-activity";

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
  const body = (await req.json().catch(() => null)) as { id?: string; on?: boolean; note?: string } | null;
  const id = String(body?.id ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "Unknown player." }, { status: 400 });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = createAdminClient() as any;
  if (body?.on === false) {
    const { error } = await sb.from("owner_recommendations").delete().eq("registration_id", id).eq("team_id", team.id);
    if (error) return Response.json({ error: "Couldn't withdraw it. Please try again." }, { status: 500 });
    await logOwnerActivity(profile, "withdraw", await regName(sb, id));
    return Response.json({ ok: true, on: false });
  }
  const { data: reg } = await sb.from("registrations").select("status").eq("id", id).maybeSingle();
  if (reg?.status !== "under_review") return Response.json({ error: "This player doesn't need a recommendation." }, { status: 409 });
  // Up to two recommendations per franchise (rule book 2.29, Nikhil 9 Dec 2026): withdraw one to pick another.
  const { data: held } = await sb.from("owner_recommendations").select("registration_id").eq("team_id", team.id).neq("registration_id", id);
  if ((held?.length ?? 0) >= 2) {
    const names = (await Promise.all(held.map((h: { registration_id: string }) => regName(sb, h.registration_id)))).filter(Boolean);
    return Response.json(
      { error: `Each franchise can recommend two players, and you've recommended ${names.length ? names.join(" and ") : "two already"}. Withdraw one of them first.` },
      { status: 409 },
    );
  }
  const note = String(body?.note ?? "").trim().slice(0, 300) || null;
  const { error } = await sb
    .from("owner_recommendations")
    .upsert({ registration_id: id, team_id: team.id, team_name: team.name, profile_id: profile.id, note }, { onConflict: "registration_id,team_id" });
  if (error) return Response.json({ error: "Couldn't save the recommendation. Please try again." }, { status: 500 });
  await logOwnerActivity(profile, "recommend", await regName(sb, id));
  return Response.json({ ok: true, on: true });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function regName(sb: any, id: string): Promise<string | null> {
  const { data } = await sb.from("registrations").select("full_name").eq("id", id).maybeSingle();
  return data?.full_name ?? null;
}
