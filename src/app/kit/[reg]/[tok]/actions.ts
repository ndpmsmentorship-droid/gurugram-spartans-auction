"use server";

import { kitTokenOk } from "@/lib/kit-link";
import { KIT_SIZES, SLEEVES, cleanName, loadPlayerKit, writeTeamKit } from "@/lib/team-kit";

// A player presses OK on their own kit link (Nikhil, 21 Dec 2026). Anyone can POST a Server Function, so the token
// is checked here too. The player may change their father’s name and sizes (Nikhil, 21 Dec); the number stays with the franchise.
export async function confirmKit(reg: string, tok: string, sizes: { name: string; tshirt: string; sleeves: string; lower: string }): Promise<{ error?: string; at?: string }> {
  if (!kitTokenOk(reg, tok)) return { error: "This link isn’t valid. Please ask the League for a new one." };
  const k = await loadPlayerKit(reg);
  if (!k) return { error: "We couldn’t find you in a squad. Please message the League." };
  const all = KIT_SIZES as readonly string[];
  const tshirt = all.includes(sizes.tshirt) ? sizes.tshirt : "";
  const lower = all.includes(sizes.lower) ? sizes.lower : "";
  const sleeves = (SLEEVES as readonly string[]).includes(sizes.sleeves) ? sizes.sleeves : "Half";
  const name = cleanName(String(sizes.name ?? "")).trim();
  if (name.replace(/[^A-Z]/g, "").length < 3) return { error: "Please type your father’s name, not just initials." };
  if (!tshirt || !lower) return { error: "Please choose both your T-shirt and lower size." };
  const at = new Date().toISOString();
  try {
    await writeTeamKit(k.team, (kit) => {
      kit.rows[reg] = { name, number: k.p.number, tshirt, sleeves, lower, at, by: "player", ok: at };
    });
  } catch (e) {
    return { error: `Not saved: ${(e as Error).message}` };
  }
  return { at };
}
