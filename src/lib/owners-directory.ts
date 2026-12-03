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
