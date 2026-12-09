// SLL-2 registrations by age bracket against what the auction needs (Nikhil, 29–30 Nov 2026).
// Same component in both apps — keep them identical:
//   gurugram-spartans-auction src/components/AgeChart.tsx (owners' Live pool, bottom)
//   playful-site              src/components/AgeChart.tsx (league /admin)
// Age = completed years on Sat 31 Jul 2027 (Rule 3.1). Brand kit v2 "Midnight Stadium": crimson bars,
// royal blue ONLY for Under 35, midnight target line, gold hatch for the 15% spare.
// Targets: 12 auction teams × squad of 18 = 216 (Rule 4). 14 teams play, but the 2 Diplomat teams
// don't take part in the auction (Nikhil, 3 Dec 2026). Under 35 ≈ 2 per squad (max 1 in the XII), 35–39 ≈ 6 per squad
// (max 4 in the XII), 40+ = the rest incl. Legends; +15% so the auction has unsold depth.
export type AgeBandKey = "Under 35" | "35–39" | "40+";
export type AgeCounts = Record<AgeBandKey, { paid: number; unpaid: number }>;

export const AGE_TEAMS = 12;
export const AGE_TARGETS: { k: AgeBandKey; sub: string; need: number; spare: number }[] = [
  { k: "Under 35", sub: "A / B", need: 24, spare: 28 },
  { k: "35–39", sub: "A / B", need: 72, spare: 83 },
  { k: "40+", sub: "A / B · Legends", need: 120, spare: 138 },
];

export function emptyAgeCounts(): AgeCounts {
  return { "Under 35": { paid: 0, unpaid: 0 }, "35–39": { paid: 0, unpaid: 0 }, "40+": { paid: 0, unpaid: 0 } };
}

const C = {
  midnight: "var(--ink, #0b1630)",
  muted: "var(--muted, rgba(11,22,48,.68))",
  line: "var(--line, rgba(11,22,48,.1))",
  crimson: "#bc2423",
  crimsonFill: "#f3c9c6",
  royal: "#1f4a9a",
  royalFill: "#b9cdf0",
  gold: "#8c6008",
  ok: "#2e7d50",
};

export default function AgeChart({ counts, unknown = 0, showPaid = true }: { counts: AgeCounts; unknown?: number; showPaid?: boolean }) {
  const unpaidAll = AGE_TARGETS.reduce((a, t) => a + counts[t.k].unpaid, 0);
  // Header total = every live registration, so it matches the admin (players without a date of birth included).
  const total = AGE_TARGETS.reduce((a, t) => a + counts[t.k].paid, 0) + unpaidAll + unknown;
  const need = AGE_TARGETS.reduce((a, t) => a + t.need, 0);
  const spare = AGE_TARGETS.reduce((a, t) => a + t.spare, 0);
  // Scale to the biggest spare (or count), rounded up to a tick, so no hatch runs past the bar end.
  const max = Math.ceil(Math.max(...AGE_TARGETS.map((t) => Math.max(t.spare, counts[t.k].paid + counts[t.k].unpaid + 5))) / 20) * 20;
  const pct = (n: number) => `${(n / max) * 100}%`;
  const ticks = Array.from({ length: Math.floor(max / 20) + 1 }, (_, i) => i * 20);
  return (
    <section aria-label="Registrations by age bracket" style={{ marginTop: 24, border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden", background: "#fff" }}>
      <div style={{ background: "linear-gradient(160deg,#14274e,#0b1630)", color: "#fff8ec", borderBottom: "4px solid #e8352b", padding: "12px 24px 12px 16px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "4px 16px", alignItems: "baseline" }}>
        <h3 className="font-display" style={{ margin: 0, fontSize: 18, textTransform: "uppercase", letterSpacing: ".03em" }}>Players by age · 31 Jul 2027</h3>
        <p style={{ margin: 0, fontSize: 13, color: "#e2e2e4" }}>
          <b style={{ color: "#fff" }}>{total}</b> players{showPaid && unpaidAll > 0 ? `, incl. ${unpaidAll} payment pending` : ""} · target <b style={{ color: "#fff" }}>{need}</b> for {AGE_TEAMS} squads of 18, {spare} with a 15% buffer
        </p>
      </div>
      <div style={{ padding: "26px 24px 10px 16px", display: "grid", gap: 22 }}>
        {AGE_TARGETS.map((t) => {
          const { paid, unpaid } = counts[t.k];
          const tot = paid + unpaid, short = t.need - tot;
          const u35 = t.k === "Under 35";
          const solid = u35 ? C.royal : C.crimson, fill = u35 ? C.royalFill : C.crimsonFill;
          return (
            <div key={t.k} style={{ display: "grid", gridTemplateColumns: "minmax(72px,120px) 1fr minmax(84px,112px)", columnGap: 20, rowGap: 12, alignItems: "center" }}>
              <div>
                <b className="font-display" style={{ display: "block", fontSize: 16, textTransform: "uppercase", color: C.midnight }}>{t.k}</b>
                <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: C.muted }}>{t.sub}</span>
              </div>
              <div role="img" aria-label={`${t.k}: ${tot} registered${showPaid ? ` (${paid} paid, ${unpaid} not paid)` : ""}, ${t.need} needed`}
                style={{ position: "relative", height: 28, background: "rgba(11,22,48,.05)", borderRadius: 4 }}>
                <div style={{ position: "absolute", top: -4, bottom: -4, left: pct(t.need), width: pct(t.spare - t.need), background: "repeating-linear-gradient(135deg,rgba(140,96,8,.2) 0 4px,transparent 4px 8px)", borderRight: `2px dashed ${C.gold}` }} />
                <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: pct(showPaid ? paid : tot), background: solid, borderRadius: "4px 0 0 4px" }} />
                {showPaid && <div style={{ position: "absolute", top: 0, bottom: 0, left: pct(paid), width: pct(unpaid), background: fill }} />}
                <div style={{ position: "absolute", top: -7, bottom: -7, left: pct(t.need), borderLeft: "3px solid #0b1630" }}>
                  <i style={{ position: "absolute", top: -16, left: -16, fontStyle: "normal", fontSize: 10, fontWeight: 800, letterSpacing: ".06em", textTransform: "uppercase", whiteSpace: "nowrap", color: C.midnight }}>Need {t.need}</i>
                </div>
              </div>
              <div style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", fontSize: 13, color: C.muted }}>
                <b className="font-display" style={{ fontSize: 19, color: C.midnight }}>{tot}</b> / {t.need}
                <br />
                <span style={{ display: "inline-block", marginTop: 3, padding: "1px 8px", borderRadius: 999, fontSize: 10.5, fontWeight: 800, letterSpacing: ".05em", textTransform: "uppercase", color: "#fff", background: short > 0 ? C.crimson : C.ok }}>
                  {short > 0 ? `${short} short` : "Target met"}
                </span>
              </div>
            </div>
          );
        })}
        <div style={{ display: "grid", gridTemplateColumns: "minmax(72px,120px) 1fr minmax(84px,112px)", columnGap: 20, rowGap: 12 }}>
          <span />
          <div style={{ position: "relative", height: 14, fontSize: 11, color: C.muted, fontVariantNumeric: "tabular-nums" }}>
            {ticks.map((x) => <span key={x} style={{ position: "absolute", left: pct(x), transform: "translateX(-50%)" }}>{x}</span>)}
          </div>
          <span />
        </div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 16px", fontSize: 12, color: C.muted, borderTop: `1px solid ${C.line}`, padding: "10px 24px 10px 16px", background: "#eef3fb" }}>
        <span><i style={{ display: "inline-block", width: 12, height: 10, background: C.royal, borderRadius: 2, marginRight: 6 }} />Under 35</span>
        <span><i style={{ display: "inline-block", width: 12, height: 10, background: C.crimson, borderRadius: 2, marginRight: 6 }} />35 and over</span>
        {showPaid && <span><i style={{ display: "inline-block", width: 12, height: 10, background: C.crimsonFill, borderRadius: 2, marginRight: 6 }} />Payment pending</span>}
        <span><i style={{ display: "inline-block", width: 3, height: 12, background: "#0b1630", marginRight: 6, verticalAlign: "middle" }} />Needed for the auction</span>
        <span><i style={{ display: "inline-block", width: 12, height: 10, background: "repeating-linear-gradient(135deg,rgba(140,96,8,.35) 0 3px,transparent 3px 6px)", borderRight: `2px dashed ${C.gold}`, marginRight: 6 }} />+15% spare</span>
        {unknown > 0 && <span>· {unknown} without a date of birth yet</span>}
      </div>
    </section>
  );
}
