// Team kit rules shared by the server and the owners' page (21 Dec 2026). See src/lib/team-kit.ts.
// Chart sizes, 28 to 52. Letter sizes map onto them (Nikhil, 21 Dec 2026): M 38, L 40, XL 42, XXL 44, 3XL 46, 4XL 48, 5XL 50, 6XL 52.
export const KIT_SIZES = ["28", "30", "32", "34", "36", "38", "40", "42", "44", "46", "48", "50", "52"] as const;
export const SLEEVES = ["Half", "Full"] as const;
// Owners submit the kit list by this time (Nikhil, 21 Dec 2026: "by tomorrow night"). Shown highlighted on the Team kit page.
export const KIT_DEADLINE = "2026-12-22T23:59:00+05:30";
export const KIT_DEADLINE_TEXT = "Tuesday 22 December, 11:59 PM";
const LETTER: Record<string, string> = { XS: "34", S: "36", M: "38", L: "40", XL: "42", "2XL": "44", XXL: "44", "3XL": "46", XXXL: "46", "4XL": "48", "5XL": "50", "6XL": "52" };
// The letter for a chart size, for labels ("46 (3XL)").
export const LETTER_OF: Record<string, string> = { "34": "XS", "36": "S", "38": "M", "40": "L", "42": "XL", "44": "XXL", "46": "3XL", "48": "4XL", "50": "5XL", "52": "6XL" };
export const SIZE_LETTERS: [string, string][] = [["M", "38"], ["L", "40"], ["XL", "42"], ["XXL", "44"], ["3XL", "46"], ["4XL", "48"], ["5XL", "50"], ["6XL", "52"]];
// Lowers go by WAIST, a different mapping (kit maker via Nikhil, 21 Dec 2026): M 30, L 32, XL 34, 2XL 36, 3XL 38, 4XL 40.
// The maker gave nothing for S/XS or 5XL/6XL, so those come through blank and the owner picks a waist.
const LOWER_LETTER: Record<string, string> = { M: "30", L: "32", XL: "34", "2XL": "36", XXL: "36", "3XL": "38", XXXL: "38", "4XL": "40" };
export const LOWER_LETTER_OF: Record<string, string> = { "30": "M", "32": "L", "34": "XL", "36": "2XL", "38": "3XL", "40": "4XL" };
export const LOWER_SIZE_LETTERS: [string, string][] = [["M", "30"], ["L", "32"], ["XL", "34"], ["2XL", "36"], ["3XL", "38"], ["4XL", "40"]];
export const toChart = (v: string | null | undefined, kind: "tshirt" | "lower" = "tshirt") => {
  const s = (v ?? "").trim().toUpperCase();
  return (kind === "lower" ? LOWER_LETTER : LETTER)[s] ?? ((KIT_SIZES as readonly string[]).includes(s) ? s : "");
};

// ok = when the player opened their WhatsApp link and pressed OK on these sizes (Nikhil, 21 Dec 2026).
export type KitRow = { name: string; number: string; tshirt: string; sleeves: string; lower: string; at?: string; by?: string; ok?: string };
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
  return out;
}
// "Ready" = nothing left to fix.
export const isReady = (probs: string[]) => probs.length === 0;

