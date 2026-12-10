import "server-only";
import { privateFile } from "@/lib/owners-private";
import { createAdminClient } from "@/lib/supabase/admin";
import { AGE_CUTOFF, RETAIN_MIN_AGE } from "@/lib/auction/owner-pool";

// Owners' Circle (Nikhil, 4 Dec 2026): every franchise owner's photo, pro introduction, phone and email,
// so owners can reach each other. Phones and emails must never be in git (this repo is public), so the
// directory is one JSON file in the PRIVATE Storage bucket `owners-private` (directory.json), read here with
// the service role and rendered only for signed-in owners and admins, never for the shared demo login.
// Photos (public/brand/owners) and bios are the same ones as on the public owners' deck.
// To update: edit the JSON and re-upload it to owners-private/directory.json (upsert).
export type CircleOwner = { name: string; role: string | null; photo: string | null; bio: string; phone: string | null; email: string | null };
export type CircleTeam = { slug: string; team: string; chip: string | null; owners: CircleOwner[] };

export async function loadOwnersDirectory(): Promise<CircleTeam[]> {
  const data = await privateFile(createAdminClient(), "directory.json");
  if (!data) return [];
  try {
    const j = JSON.parse(await data.text()) as { teams?: CircleTeam[] };
    return j.teams ?? [];
  } catch {
    return [];
  }
}

// Recommendations shown to every owner in the Owners' Circle (Nikhil, 10 Dec 2026). Per franchise:
// `confirmed` = players the League has recorded as its recommendations (retentions.json `recommended`, plus portal
// recommendations whose registration is approved); `pending` = portal recommendations still with the Committee.
// `retained` (Nikhil, 10 Dec 2026, reversing "no retentions here" of 4 Dec): players each franchise retained, from
// retentions.json `retained`, named from player_master so it shows before they register. Same age rule as the live
// pool (owner-pool.ts): anyone under RETAIN_MIN_AGE on AGE_CUTOFF is not a valid retention and is left out.
export type CircleRecs = Record<string, { confirmed: string[]; pending: number; retained: string[] }>;
// Names as typed in forms: "MONU THAPA" / "Jasneet singh kohli" → "Monu Thapa" / "Jasneet Singh Kohli". Words already
// in mixed case ("McDonald") are left alone.
const tidy = (n: string) =>
  n.trim().split(/\s+/).map((w) => (w === w.toUpperCase() || w === w.toLowerCase() ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w)).join(" ");
export async function loadRecommendations(teams: string[]): Promise<CircleRecs> {
  const sb = createAdminClient();
  const out: CircleRecs = Object.fromEntries(teams.map((t) => [t, { confirmed: [], pending: 0, retained: [] }]));
  let ret: Record<string, { recommended?: string[]; retained?: string[] }> = {};
  try {
    const data = await privateFile(sb, "retentions.json");
    if (data) ret = JSON.parse(await data.text());
  } catch {}
  const { data: rows } = await sb.from("owner_recommendations").select("registration_id, team_name");
  const recs = (rows ?? []) as { registration_id: string; team_name: string }[];
  const masters = Object.values(ret).flatMap((v) => v.recommended ?? []);
  const keptIds = Object.values(ret).flatMap((v) => v.retained ?? []);
  const [{ data: byM }, { data: byR }, { data: keptM }, { data: keptR }] = await Promise.all([
    masters.length ? sb.from("registrations").select("id, full_name, status, master_id").eq("season", "SDLL-S2").in("master_id", masters) : Promise.resolve({ data: [] }),
    recs.length ? sb.from("registrations").select("id, full_name, status").in("id", recs.map((r) => r.registration_id)) : Promise.resolve({ data: [] }),
    keptIds.length ? sb.from("player_master").select("id, full_name, dob").in("id", keptIds) : Promise.resolve({ data: [] }),
    keptIds.length ? sb.from("registrations").select("full_name, master_id, dob").eq("season", "SDLL-S2").in("master_id", keptIds) : Promise.resolve({ data: [] }),
  ]);
  const keptMaster = new Map(((keptM ?? []) as { id: string; full_name: string; dob: string | null }[]).map((m) => [m.id, m]));
  const keptReg = new Map(((keptR ?? []) as { full_name: string; master_id: string; dob: string | null }[]).map((r) => [r.master_id, r]));
  const ageOn = (dob: string | null) => {
    if (!dob) return null;
    const b = new Date(dob), c = new Date(AGE_CUTOFF);
    if (Number.isNaN(b.getTime())) return null;
    return c.getFullYear() - b.getFullYear() - (c.getMonth() < b.getMonth() || (c.getMonth() === b.getMonth() && c.getDate() < b.getDate()) ? 1 : 0);
  };
  const regM = new Map(((byM ?? []) as { id: string; full_name: string; master_id: string }[]).map((r) => [r.master_id, r]));
  const regR = new Map(((byR ?? []) as { id: string; full_name: string; status: string }[]).map((r) => [r.id, r]));
  const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const slot = (t: string) => out[Object.keys(out).find((k) => key(k) === key(t)) ?? ""];
  for (const [t, v] of Object.entries(ret)) {
    const o = slot(t);
    if (!o) continue;
    for (const id of v.retained ?? []) {
      const r = keptReg.get(id), m = keptMaster.get(id);
      const name = r?.full_name ?? m?.full_name;
      const y = ageOn(r?.dob ?? m?.dob ?? null);
      if (name && !(y != null && y < RETAIN_MIN_AGE) && !o.retained.includes(tidy(name))) o.retained.push(tidy(name));
    }
    for (const m of v.recommended ?? []) {
      const r = regM.get(m);
      if (r && !o.confirmed.includes(tidy(r.full_name))) o.confirmed.push(tidy(r.full_name));
    }
  }
  for (const rec of recs) {
    const o = slot(rec.team_name);
    const r = regR.get(rec.registration_id);
    if (!o || !r || r.status === "rejected" || r.status === "withdrawn") continue;
    if (r.status === "approved") {
      if (!o.confirmed.includes(tidy(r.full_name))) o.confirmed.push(tidy(r.full_name));
    } else o.pending++;
  }
  return out;
}
