"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/auth";
import { getAuctionSeasonId, OWNER_DIVISIONS } from "@/lib/auction/target";
import { KIT_SIZES, SLEEVES, MAX_EXTRAS, cleanName, cleanNumber, cleanExtra, extraProblems, squadRegs, teamKey, writeTeamKit, loadTeamKit, withProblems, isReady, type ExtraRow } from "@/lib/team-kit";

// Team kit (21 Dec 2026). Server Functions are reachable by a direct POST, so each one checks the caller: an admin,
// or the franchise login that owns this team. A player must be in that team's squad.
async function mayEdit(team: string): Promise<{ who: string } | { error: string }> {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "Please sign in again." };
  if (profile.role === "admin") return { who: `admin:${profile.id}` };
  if (profile.role !== "owner") return { error: "Only the franchise can change its kit list." };
  const seasonId = await getAuctionSeasonId();
  const sb = createAdminClient() as unknown as { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any
  const { data } = await sb.from("teams").select("name").eq("season_id", seasonId).in("division", OWNER_DIVISIONS).eq("owner_profile_id", profile.id);
  const mine = ((data ?? []) as { name: string }[]).some((t) => teamKey(t.name) === teamKey(team));
  return mine ? { who: `owner:${profile.id}` } : { error: "You can change only your own franchise’s list." };
}

export async function saveKitRow(team: string, reg: string, row: { name: string; number: string; tshirt: string; sleeves: string; lower: string }): Promise<{ error?: string; at?: string }> {
  const ok = await mayEdit(team);
  if ("error" in ok) return ok;
  if (!(await squadRegs(team)).has(reg)) return { error: "That player isn’t in this squad." };
  const sizes = KIT_SIZES as readonly string[];
  const clean = {
    name: cleanName(String(row.name ?? "")).trim(),
    number: cleanNumber(String(row.number ?? "")),
    tshirt: sizes.includes(row.tshirt) ? row.tshirt : "",
    sleeves: (SLEEVES as readonly string[]).includes(row.sleeves) ? row.sleeves : "Half",
    lower: sizes.includes(row.lower) ? row.lower : "",
  };
  const at = new Date().toISOString();
  try {
    // Keep the player's OK only while the name and sizes they confirmed are unchanged.
    await writeTeamKit(team, (k) => {
      const prev = k.rows[reg];
      const same = prev?.ok && prev.name === clean.name && prev.tshirt === clean.tshirt && prev.lower === clean.lower && prev.sleeves === clean.sleeves;
      k.rows[reg] = { ...clean, at, by: ok.who, ...(same ? { ok: prev.ok } : {}) };
    });
  } catch (e) {
    return { error: `Not saved: ${(e as Error).message}` };
  }
  return { at };
}

export async function submitKit(team: string): Promise<{ error?: string; at?: string }> {
  const ok = await mayEdit(team);
  if ("error" in ok) return ok;
  const kit = await loadTeamKit(team);
  if (!kit) return { error: "No squad found." };
  const left = withProblems(kit).filter((p) => !isReady(p.problems)).length;
  if (left) return { error: `${left} player${left === 1 ? "" : "s"} still need${left === 1 ? "s" : ""} a fix before you submit.` };
  const xl = kit.extras.filter((e) => extraProblems(e).length).length;
  if (xl) return { error: `${xl} extra kit${xl === 1 ? "" : "s"} still need${xl === 1 ? "s" : ""} a fix before you submit.` };
  const at = new Date().toISOString();
  // Save every row as shown, so the League's copy no longer depends on the registration defaults.
  await writeTeamKit(team, (k) => {
    for (const p of kit.players) k.rows[p.reg] ??= { name: p.name, number: p.number, tshirt: p.tshirt, sleeves: p.sleeves, lower: p.lower, at, by: ok.who };
    k.submittedAt = at; k.submittedBy = ok.who;
  });
  return { at };
}

// Extra kits (22 Dec 2026): the owner's whole list of extra sets, saved in one go (the page sends it after each edit).
export async function saveKitExtras(team: string, extras: Partial<ExtraRow>[]): Promise<{ error?: string; at?: string }> {
  const ok = await mayEdit(team);
  if ("error" in ok) return ok;
  if (!Array.isArray(extras)) return { error: "Not saved." };
  if (extras.length > MAX_EXTRAS) return { error: `At most ${MAX_EXTRAS} extra entries: raise the quantity on one instead.` };
  const clean = extras.map((e) => { const c = cleanExtra(e); return { ...c, name: c.name.trim(), for: c.for.trim() }; });
  const at = new Date().toISOString();
  try {
    await writeTeamKit(team, (k) => { k.extras = clean; });
  } catch (e) {
    return { error: `Not saved: ${(e as Error).message}` };
  }
  return { at };
}
