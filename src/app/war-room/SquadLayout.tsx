"use client";

import { SLOTS, XII, GROUPS } from "./PoolAnalytics";
import s from "./PoolAnalytics.module.css";

// "Our squad" in the War Room drawn exactly like the Plan tab's "Your squad · XII + bench" (Nikhil, 17 Dec 2026),
// filled with the players the franchise actually has. Read-only: owners and bought players are placed by role,
// the same way the Plan places owners (batters and owner all-rounders open, bowlers No. 10–12, keeper No. 6).
export type SquadMember = {
  id: string;
  name: string;
  role: string | null;
  keeper: boolean;
  price: number | null;
  acquired: string | null;
  note?: string;
  cat?: string; // "A" | "B" | "Special" (Legend), for the SLL-2 rules check
  u35?: boolean;
};

function roleOf(m: SquadMember) {
  const r = (m.role ?? "").toLowerCase();
  if (m.keeper || /keep/.test(r)) return "Keeper";
  if (/all.?rounder/.test(r)) return "All-rounder";
  if (/bowl|spin|pace|fast|medium/.test(r) && !/bat/.test(r)) return "Bowler";
  return "Batter";
}

export function placeSquad(members: SquadMember[]) {
  const slots: (SquadMember | null)[] = SLOTS.map(() => null);
  const own = (m: SquadMember) => m.acquired === "owner" || m.acquired === "retained";
  const sorted = [...members].sort((a, b) => Number(own(b)) - Number(own(a)) || (b.price ?? 0) - (a.price ?? 0));
  const XI = [...Array(XII).keys()];
  for (const m of sorted) {
    const r = roleOf(m);
    const want =
      r === "Bowler" ? [9, 10, 11] :
      r === "Keeper" ? [5] :
      r === "All-rounder" ? (own(m) ? [0, 1, 2, 3, 4] : [7, 8, 6]) :
      [0, 1, 2, 3, 4, 6];
    let at = [...want, ...XI].find((i) => !slots[i]);
    if (at == null) at = slots.findIndex((x) => !x);
    if (at == null || at < 0) continue;
    slots[at] = m;
  }
  return { slots, roleOf };
}

const tag = (m: SquadMember) =>
  m.acquired === "owner" ? "Owner" : m.acquired === "retained" ? "Retained" : m.acquired === "rtm" ? "RTM" : m.price != null ? `Bought ${m.price.toLocaleString("en-IN")} pts` : "Bought";

// The Plan tab's "Rules check · SLL-2 rules" (PoolAnalytics), on the squad the franchise actually has, with the XII as
// placed here (18 Dec 2026: "our squad should be in the same format as this"). The 35–39 limit needs the date of
// birth, which the War Room does not carry: it stays on the Plan tab.
function sll2Rules(slots: (SquadMember | null)[]): [boolean | null, string][] {
  const all = slots.filter(Boolean) as SquadMember[];
  const xi = slots.slice(0, XII).map((m, i) => ({ m, i })).filter((x) => x.m) as { m: SquadMember; i: number }[];
  const leg = all.filter((m) => m.cat === "Special").length;
  const a = all.filter((m) => m.cat === "A").length;
  const u35 = all.filter((m) => m.u35).length;
  const xiLeg = xi.filter((x) => x.m.cat === "Special");
  const xiA = xi.filter((x) => x.m.cat === "A").length;
  const xiU35 = xi.filter((x) => x.m.u35).length;
  return [
    [null, "Squad of 18"],
    [all.length === 18, `Squad: ${all.length} of 18, a squad of 18 is mandatory`],
    [leg === 2, `Legends in the squad: ${leg} of 2 (two are mandatory)`],
    [a <= 6, `Category A in the squad: ${a} of max 6`],
    [u35 <= 2, `Under 35 in the squad: ${u35} of max 2`],
    [null, "Playing XII (slots 1–12)"],
    [xiU35 <= 1, `Under 35: ${xiU35} of max 1`],
    [xiLeg.length >= 1, `Legend in the XII: ${xiLeg.length} (at least 1 is mandatory; 25-run penalty if none)`],
    ...(xiLeg.length ? [[xiLeg.every((x) => x.i <= 3), "A Legend must bat in the top 4"] as [boolean, string]] : []),
    [xiA <= 5, `Category A in the XII: ${xiA} of max 5, whatever their age`],
  ];
}

export default function SquadLayout({ members, onOpen, rules }: { members: SquadMember[]; onOpen?: (id: string) => void; rules?: boolean }) {
  const { slots } = placeSquad(members);
  const xi = slots.slice(0, XII).filter(Boolean).length;
  const all = slots.filter(Boolean).length;
  const body = (
    <div>
      <div className={s.chips} style={{ marginTop: 8 }}>
        <span className={xi === 12 ? s.full : ""}>XII {xi}/12</span>
        <span className={all === 18 ? s.full : ""}>Squad {all}/18</span>
      </div>
      {GROUPS.map(([g, title, col]) => (
        <div key={g}>
          <p className={s.grpT} style={{ ["--c" as string]: col }}><i />{title}</p>
          <ol className={s.slots}>
            {SLOTS.map((sl, i) => {
              if (sl.group !== g) return null;
              const m = slots[i];
              return (
                <li
                  key={i}
                  className={`${s.slot} ${m ? `${s.filled} ${s.locked}` : ""}`}
                  style={m ? undefined : { cursor: "default" }}
                  tabIndex={m ? 0 : -1}
                  onClick={() => m && onOpen?.(m.id)}
                  onKeyDown={(e) => { if (m && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onOpen?.(m.id); } }}
                >
                  <b>{i < XII ? i + 1 : "B"}</b>
                  <span className={s.who}>
                    <span className={s.lab}>{sl.label}</span>
                    {m ? (<>{m.name}<small>{tag(m)} · {roleOf(m)}{m.note ? ` · ${m.note}` : ""}</small></>) : <span className={s.fill} style={{ color: "var(--muted)", fontWeight: 500 }}>Open</span>}
                  </span>
                  <span />
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
  if (!rules) return body;
  return (
    <div className={s.plan}>
      {body}
      <div>
        <p className={s.grpT}>Rules check · SLL-2 rules</p>
        <ul className={s.rules}>
          {sll2Rules(slots).map(([ok, t]) => ok === null ? <li key={t} className={s.rh}>{t}</li> : (
            <li key={t} className={ok ? "" : s.bad}><span className={ok ? s.ok : s.no}>{ok ? "✓" : "!"}</span><span>{t}</span></li>
          ))}
          <li><span /><span>Aged 35–39 in the XII (max 4) is checked on your Plan tab.</span></li>
        </ul>
      </div>
    </div>
  );
}
