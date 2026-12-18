// Rule 12.3, the secret tender (Nikhil, 15 Dec 2026): open bidding stops at the category cap; every team still in
// gives ONE sealed final figure, from the cap up to 1,50,000 pts in any category. Highest wins and pays that figure;
// the same highest figure = a lucky draw in front of all the teams. Shared by the server and the three screens.
import { SLL2_SQUAD } from "@/lib/auction/rules";
import { normCategory } from "@/lib/scout/tier";

export const SEALED_MAX = 150000;
export const SEALED_SECONDS = 60;

export const sealedMin = (category: string | null | undefined) => {
  const c = normCategory(category);
  return c === "Special" ? SLL2_SQUAD.cap.Legend : c === "B" || c == null ? SLL2_SQUAD.cap.B : SLL2_SQUAD.cap.A;
};

export type SealedTeam = { id: string; name: string };
export type SealedResult = { team: SealedTeam; amount: number; paper?: boolean };

/** What any screen may know. No amount, for anyone, until the reveal. */
export type SealedPublic = {
  id: string;
  status: "open" | "revealed";
  player: string;
  category: string | null;
  min: number;
  max: number;
  teams: (SealedTeam & { in: boolean })[];
  endsAt: number;
  now: number;
  /** lowest to highest, set at the reveal */
  results: SealedResult[] | null;
  revealedAt: number | null;
  /** the winner; null while a tie waits for the draw */
  winner: SealedResult | null;
  tied: SealedTeam[];
  drawn: boolean;
};

/** Reveal choreography, the same clock on every screen so no phone spoils the hall. */
export const REVEAL = { countdown: 4000, each: 2600, hold: 700 };
export const revealEnds = (n: number) => REVEAL.countdown + n * REVEAL.each + REVEAL.hold;

/** Why this figure can't be accepted, or null. */
export function figureError(amount: number, min: number, max: number, left: number): string | null {
  const r = (n: number) => "$" + n.toLocaleString("en-IN");
  if (!Number.isInteger(amount)) return "Enter a whole number of rupees.";
  if (amount < min) return `The figure can't be below the cap, ${r(min)}.`;
  if (amount > max) return `The figure can't be above ${r(max)}.`;
  if (amount > left) return `You have only ${r(left)} left in your purse.`;
  return null;
}

/** 125000 → "1 lakh 25 thousand": a second look at the number before it is locked. */
export function inWords(n: number): string {
  const l = Math.floor(n / 100000), t = Math.floor((n % 100000) / 1000), r = n % 1000;
  return [l && `${l} lakh`, t && `${t} thousand`, r && `${r}`].filter(Boolean).join(" ") + " rupees";
}
