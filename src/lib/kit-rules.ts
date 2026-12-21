// Team kit rules shared by the server and the owners' page (21 Dec 2026). See src/lib/team-kit.ts.
export const KIT_SIZES = ["28", "30", "32", "34", "36", "38", "40", "42", "44", "3XL", "4XL"] as const;
export const SLEEVES = ["Half", "Full"] as const;
// Owners submit the kit list by this time (Nikhil, 21 Dec 2026: "by tomorrow night"). Shown highlighted on the Team kit page.
export const KIT_DEADLINE = "2026-12-22T23:59:00+05:30";
export const KIT_DEADLINE_TEXT = "Tuesday 22 December, 11:59 PM";
const LETTER: Record<string, string> = { XS: "34", S: "36", M: "38", L: "40", XL: "42", "2XL": "44", XXL: "44", "3XL": "3XL", XXXL: "3XL", "4XL": "4XL" };
export const toChart = (v: string | null | undefined) => {
  const s = (v ?? "").trim().toUpperCase();
  return LETTER[s] ?? ((KIT_SIZES as readonly string[]).includes(s) ? s : "");
};

export type KitRow = { name: string; number: string; tshirt: string; sleeves: string; lower: string; at?: string; by?: string };
export const cleanName = (s: string) => s.replace(/[^A-Za-z .'-]/g, "").replace(/\s+/g, " ").trimStart().slice(0, 24).toUpperCase();
export const cleanNumber = (s: string) => s.replace(/\D/g, "").slice(0, 3);

// Two players in a team may wear the same number (Nikhil, 21 Dec 2026), so a repeated number is not a problem.
export function kitProblems(p: KitRow): string[] {
  const out: string[] = [];
  if (!p.name.trim()) out.push("Father’s name missing");
  else if (p.name.replace(/[^A-Z]/gi, "").length < 3) out.push("Initials only: check the name");
  if (!p.number) out.push("Number missing");
  if (!p.tshirt) out.push("T-shirt size missing");
  if (!p.lower) out.push("Lower size missing");
  if (p.tshirt === "3XL" || p.tshirt === "4XL" || p.lower === "3XL" || p.lower === "4XL") out.push("Above the chart: the League confirms with the maker");
  return out;
}
// "Ready" = nothing to fix except a size above the chart, which only the League can settle.
export const isReady = (probs: string[]) => probs.every((x) => x.startsWith("Above the chart"));

