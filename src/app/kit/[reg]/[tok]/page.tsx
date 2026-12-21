import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { kitTokenOk } from "@/lib/kit-link";
import { loadPlayerKit } from "@/lib/team-kit";
import PlayerKit from "./PlayerKit";

export const dynamic = "force-dynamic";
// The WhatsApp preview for players says SLL Help Desk, not the owners' portal (Nikhil, 21 Dec 2026).
const SHARE = {
  title: "SLL Help Desk",
  description: "Check your Season 2 kit: jersey name, number and sizes. If all is right, tap OK.",
  images: [{ url: "/spartansscout/brand/meta/sll-help-desk-og.jpg", width: 1200, height: 630, alt: "SLL Help Desk: check your team kit details and tap OK" }],
};
export const metadata: Metadata = {
  title: "SLL Help Desk: your Season 2 kit",
  description: SHARE.description,
  robots: { index: false, follow: false },
  openGraph: { ...SHARE, siteName: "SLL Help Desk", type: "website" },
  twitter: { ...SHARE, card: "summary_large_image" },
};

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
      player={p.player} number={p.number}
      sizes={{ name: p.name, tshirt: p.tshirt, sleeves: p.sleeves, lower: p.lower }}
      ok={p.ok ?? null}
    />
  );
}
