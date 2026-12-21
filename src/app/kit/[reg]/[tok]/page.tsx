import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { kitTokenOk } from "@/lib/kit-link";
import { loadPlayerKit } from "@/lib/team-kit";
import PlayerKit from "./PlayerKit";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your SLL Season 2 kit", robots: { index: false, follow: false } };

// A player's own kit link, sent from Nikhil's WhatsApp (21 Dec 2026): their jersey name, number and sizes, and an
// OK button. No sign-in; the token in the link is checked. Shows names and sizes only.
export default async function Page({ params }: { params: Promise<{ reg: string; tok: string }> }) {
  const { reg, tok } = await params;
  if (!kitTokenOk(reg, tok)) notFound();
  const k = await loadPlayerKit(reg);
  if (!k) notFound();
  const { p } = k;
  return (
    <PlayerKit
      reg={reg} tok={tok} team={k.team} logo={k.logo}
      player={p.player} name={p.name} number={p.number}
      sizes={{ tshirt: p.tshirt, sleeves: p.sleeves, lower: p.lower }}
      ok={p.ok ?? null}
    />
  );
}
