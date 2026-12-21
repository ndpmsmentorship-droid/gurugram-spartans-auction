"use server";

import { getCurrentProfile } from "@/lib/auth";
import { markKitSent } from "@/lib/kit-sent";

// Records that a player's kit link was opened in WhatsApp, so nobody sends it twice. Admins only.
export async function markSent(reg: string): Promise<{ error?: string; at?: string }> {
  const profile = await getCurrentProfile();
  if (profile?.role !== "admin") return { error: "Admins only." };
  try {
    return { at: await markKitSent(reg, profile.display_name || profile.id) };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function clearSent(reg: string): Promise<{ error?: string }> {
  const profile = await getCurrentProfile();
  if (profile?.role !== "admin") return { error: "Admins only." };
  try {
    await markKitSent(reg, null);
    return {};
  } catch (e) {
    return { error: (e as Error).message };
  }
}
