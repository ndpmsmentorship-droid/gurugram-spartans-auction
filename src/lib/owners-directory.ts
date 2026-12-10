import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

// Owners' Circle (Nikhil, 4 Dec 2026): every franchise owner's photo, pro introduction, phone and email,
// so owners can reach each other. Phones and emails must never be in git (this repo is public), so the
// directory is one JSON file in the PRIVATE Storage bucket `owners-private` (directory.json), read here with
// the service role and rendered only for signed-in owners and admins, never for the shared demo login.
// Photos (public/brand/owners) and bios are the same ones as on the public owners' deck.
// To update: edit the JSON and re-upload it to owners-private/directory.json (upsert).
export type CircleOwner = { name: string; role: string | null; photo: string | null; bio: string; phone: string | null; email: string | null };
export type CircleTeam = { slug: string; team: string; chip: string | null; owners: CircleOwner[] };

export async function loadOwnersDirectory(): Promise<CircleTeam[]> {
  const { data, error } = await createAdminClient().storage.from("owners-private").download("directory.json");
  if (error || !data) return [];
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
export type CircleRecs = Record<string, { confirmed: string[]; pending: number }>;
const tidy = (n: string) => (n === n.toUpperCase() ? n.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : n);
export async function loadRecommendations(teams: string[]): Promise<CircleRecs> {
  const sb = createAdminClient();
  const out: CircleRecs = Object.fromEntries(teams.map((t) => [t, { confirmed: [], pending: 0 }]));
  let ret: Record<string, { recommended?: string[] }> = {};
  try {
    const { data } = await sb.storage.from("owners-private").download("retentions.json");
    if (data) ret = JSON.parse(await data.text());
  } catch {}
  const { data: rows } = await sb.from("owner_recommendations").select("registration_id, team_name");
  const recs = (rows ?? []) as { registration_id: string; team_name: string }[];
  const masters = Object.values(ret).flatMap((v) => v.recommended ?? []);
  const [{ data: byM }, { data: byR }] = await Promise.all([
    masters.length ? sb.from("registrations").select("id, full_name, status, master_id").eq("season", "SDLL-S2").in("master_id", masters) : Promise.resolve({ data: [] }),
    recs.length ? sb.from("registrations").select("id, full_name, status").in("id", recs.map((r) => r.registration_id)) : Promise.resolve({ data: [] }),
  ]);
  const regM = new Map(((byM ?? []) as { id: string; full_name: string; master_id: string }[]).map((r) => [r.master_id, r]));
  const regR = new Map(((byR ?? []) as { id: string; full_name: string; status: string }[]).map((r) => [r.id, r]));
  const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const slot = (t: string) => out[Object.keys(out).find((k) => key(k) === key(t)) ?? ""];
  for (const [t, v] of Object.entries(ret)) {
    const o = slot(t);
    if (!o) continue;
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
