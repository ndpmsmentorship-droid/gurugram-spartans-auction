"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { usernameToEmail } from "@/lib/owner-auth";
import { usclClosed } from "@/lib/league";
import { logOwnerActivity } from "@/lib/owner-activity";

export type AuthActionState = { error: string } | null;

export async function signIn(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = usernameToEmail(String(formData.get("email") || ""));
  const password = String(formData.get("password") || "");
  const next = String(formData.get("next") || "/scout");

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Wrong username/email or password." };

  if (usclClosed() && user) {
    const { data: prof } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (prof?.role !== "admin") {
      await supabase.auth.signOut();
      return { error: "The USCL auction has closed — owner access ended at midnight. Thank you for taking part." };
    }
  }

  if (user?.app_metadata?.must_change_password) redirect("/change-password");

  // When the user came straight to /login (no deep-link), send owners to their
  // portal and everyone else to the pool.
  let dest = next;
  if (next === "/scout" && user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (profile?.role === "owner") dest = "/owners";
  }
  if (user) {
    const { data: who } = await supabase.from("profiles").select("id, role").eq("id", user.id).maybeSingle();
    if (who?.role === "owner") await logOwnerActivity(who, "login");
  }

  redirect(dest);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
