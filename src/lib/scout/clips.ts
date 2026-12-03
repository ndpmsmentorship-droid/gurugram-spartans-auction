import cvMap from "@/data/cv-map.json";

// Pool name -> the player's page in the CricVideos ball library, when he is on
// film there (scripts/build-cv-map.py). Bowling clips first: that is what an
// auction call usually turns on.
const CV = cvMap as Record<string, { batter?: string; bowler?: string }>;

export function clipsUrl(fullName: string | null | undefined): string | null {
  const lib = fullName ? CV[fullName] : undefined;
  const kind = lib?.bowler ? "bowler" : lib?.batter ? "batter" : null;
  return kind ? `https://www.cricvideos.in/spartans/?p=${kind}-${encodeURIComponent(lib![kind]!)}` : null;
}

// For the owners' portal: the same clips page, reached through the portal's library sign-in (api/library),
// so an owner is let in with full access and the library's "Back" button returns to the tab he left.
export function ownerClipsUrl(fullName: string | null | undefined, tab: "plan" | "pool" | "live"): string | null {
  const u = clipsUrl(fullName);
  if (!u) return null;
  const path = u.replace("https://www.cricvideos.in", "");
  return `/spartansscout/api/library?to=${encodeURIComponent(path)}&tab=${tab}`;
}
