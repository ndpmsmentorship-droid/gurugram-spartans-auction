// Team kit rules shared by the server and the owners' page (21 Dec 2026). See src/lib/team-kit.ts.
// Chart sizes, 28 to 54 (jerseys go up to 54: Nikhil, 22 Dec 2026). Letter sizes map onto them (Nikhil, 21 Dec 2026):
// M 38, L 40, XL 42, XXL 44, 3XL 46, 4XL 48, 5XL 50, 6XL 52. 54 has no letter given.
export const KIT_SIZES = ["28", "30", "32", "34", "36", "38", "40", "42", "44", "46", "48", "50", "52", "54"] as const;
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


// Extra kits (Nikhil, 22 Dec 2026): a franchise may order more sets beyond its 18. Each entry: name and number (both
// optional), sizes, sleeves and how many. Sizes default to XL (T-shirt 42, lower waist 34). The lower may be "Not needed"
// (saved as ""); the T-shirt is always ordered (Nikhil, 22 Dec 2026).
export const MAX_EXTRAS = 40;
export const MAX_QTY = 20;
export const EXTRA_TSHIRT = "42"; // XL
export const EXTRA_LOWER = "34"; // XL by waist
export type ExtraRow = { id: string; name: string; number: string; tshirt: string; sleeves: string; lower: string; qty: number };
export function cleanExtra(e: Partial<ExtraRow>): ExtraRow {
  const sizes = KIT_SIZES as readonly string[];
  const q = Math.floor(Number(e.qty));
  return {
    id: String(e.id ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 16) || Math.random().toString(36).slice(2, 10),
    name: cleanName(String(e.name ?? "")),
    number: cleanNumber(String(e.number ?? "")),
    tshirt: sizes.includes(String(e.tshirt)) ? String(e.tshirt) : EXTRA_TSHIRT,
    sleeves: (SLEEVES as readonly string[]).includes(String(e.sleeves)) ? String(e.sleeves) : "Half",
    lower: e.lower === "" ? "" : sizes.includes(String(e.lower)) ? String(e.lower) : EXTRA_LOWER,
    qty: Number.isFinite(q) && q >= 1 ? Math.min(q, MAX_QTY) : 1,
  };
}

// Size labels, letter first (Nikhil, 26 Dec 2026). Players read the maker's lower number as their waist in inches and
// picked 40 or 42 (4XL/5XL) with an L T-shirt; the number is the maker's size code (for a lower it equals the length).
// So every list shows "L · 32", and a lower two or more sizes away from the T-shirt gets a warning. Lower 28 and 42–46,
// and T-shirt 54, follow the maker's steps (two per size); they are labels only, nothing is converted with them.
export const T_LETTER: Record<string, string> = { "34": "XS", "36": "S", "38": "M", "40": "L", "42": "XL", "44": "2XL", "46": "3XL", "48": "4XL", "50": "5XL", "52": "6XL", "54": "7XL" };
export const LOWER_CODE_LETTER: Record<string, string> = { "28": "S", "30": "M", "32": "L", "34": "XL", "36": "2XL", "38": "3XL", "40": "4XL", "42": "5XL", "44": "6XL", "46": "7XL" };
export const sizeOption = (code: string, kind: "tshirt" | "lower") => {
  const l = (kind === "lower" ? LOWER_CODE_LETTER : T_LETTER)[code];
  return l ? `${l} · ${code}` : code;
};
// The same letter as the T-shirt, or one smaller, is the usual fit. Two or more apart: ask the player to check.
export function fitWarning(tshirt: string, lower: string): string | null {
  if (!tshirt || !lower) return null;
  const gap = (Number(lower) - (Number(tshirt) - 8)) / 2;
  const t = T_LETTER[tshirt] ?? tshirt, lo = LOWER_CODE_LETTER[lower] ?? lower;
  if (gap >= 2) return `Lower ${lo} is ${gap} sizes bigger than your ${t} T-shirt. The lower number is the maker’s size code, not your waist in inches. Most players take the same letter as their T-shirt, or one smaller.`;
  if (gap <= -3) return `Lower ${lo} is ${-gap} sizes smaller than your ${t} T-shirt. Please check it’s right.`;
  return null;
}
