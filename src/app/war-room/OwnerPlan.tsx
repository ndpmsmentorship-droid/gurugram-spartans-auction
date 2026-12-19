"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getHall, onHallChange, withHallSales } from "@/lib/hall-client";
import { normCategory } from "@/lib/scout/tier";
import { DEFAULT_RULES, SLL2_SQUAD, inr } from "@/lib/auction/rules";
import { LEAGUE } from "@/lib/league";
import type { PlanPlayer } from "@/lib/auction/planner";
import { catLabel } from "@/lib/scout/tier";
import TeamCrest from "@/app/TeamCrest";
import { Tile } from "./WarRoom";
import PoolAnalytics from "./PoolAnalytics";
import { MarkerKey } from "./Markers";

export type PlanTeam = { id: string; name: string; purse_total: number; purse_max: number | null; logo_url?: string | null };
export type PoolPlayer = Omit<PlanPlayer, "cat"> & { auction_category: string | null; photo_url?: string | null };

const R = DEFAULT_RULES;

// The Plan tab (25 Nov 2026, Nikhil): the owner's own playing XII is the job — owners first,
// then each slot picked from the live pool with our sorted suggestions in the right column
// (DreamXII). The purse tiles sit at the foot (War Room row), so planning is practice for
// auction night. The old strategy cards, batting-order / bowling-attack boxes and to-buy list
// were replaced by the XII builder (old version in git history before this change).
export default function OwnerPlan(props: { seasonId: string; profileId: string; team: PlanTeam; players: PoolPlayer[]; leagueName?: string }) {
  const [players, setPlayers] = useState(props.players);
  const [synced, setSynced] = useState<number | null>(null);
  const [team, setTeam] = useState(props.team);

  // Sales and top-ups land while the owner plans: refresh every 10 s.
  useEffect(() => {
    const sb = createClient();
    let alive = true;
    const pull = async () => {
      const [sold, t, hall] = await Promise.all([
        sb.from("scout_players").select("id, team_id, sold_price").not("team_id", "is", null),
        sb.from("teams").select("purse_total, purse_max").eq("id", props.team.id).maybeSingle(),
        getHall(),   // sales made in the auction hall on the organiser's laptop (src/lib/hall.ts)
      ]);
      if (!alive) return;
      setSynced(Date.now());
      // SLL-2 (20 Dec 2026): needs only the hall, not the database; a failed hall read keeps the squads as they were.
      if (LEAGUE === "sdll" ? !!hall : sold.data) {
        // SLL-2: teams come from the hall (page.tsx puts retained players and owners on their teams; the database
        // still holds Season 1 / test sales), so start from those and lay the hall's sales over them (18 Dec 2026).
        type Row = { id: string; team_id: string; sold_price: number | null };
        const base = LEAGUE === "sdll"
          ? (props.players.filter((p) => p.team_id).map((p) => ({ id: p.id, team_id: p.team_id, sold_price: p.sold_price ?? null })) as Row[])
          : (sold.data as unknown as Row[]);
        const rows = withHallSales(base, props.players, hall);
        const m = new Map(rows.map((r) => [r.id, r]));
        setPlayers((ps) =>
          ps.map((p) => {
            const s = m.get(p.id);
            const team_id = s?.team_id ?? null, sold_price = s?.sold_price ?? null;
            return p.team_id === team_id && p.sold_price === sold_price ? p : { ...p, team_id, sold_price };
          }),
        );
      }
      const row = t.data as unknown as { purse_total: number; purse_max: number | null } | null;
      if (row) setTeam((x) => (x.purse_total === Number(row.purse_total) && x.purse_max === row.purse_max ? x : { ...x, purse_total: Number(row.purse_total), purse_max: row.purse_max }));
    };
    const id = setInterval(pull, 5000); // 5 s on auction night (18 Dec 2026; was 10 s)
    const offHall = onHallChange(() => void pull()); // the hall changed: fetch now
    return () => {
      alive = false;
      clearInterval(id);
      offHall();
    };
  }, [props.team.id]);

  const mine = useMemo(() => players.filter((p) => p.team_id === team.id), [players, team.id]);
  const spent = mine.reduce((a, p) => a + (p.sold_price ?? 0), 0);
  const purseLeft = team.purse_total - spent;
  const sll2 = LEAGUE === "sdll";
  const target = sll2 ? SLL2_SQUAD.size : Math.max(R.squadMin, 12);
  const floor = sll2 ? SLL2_SQUAD.base.B : R.base.B; // cheapest way to fill a slot
  // SLL-2: the hall's rule (19 Dec 2026): keep every other open place at base, a Legend still needed at 15,000 and
  // any other at 20,000, and never above the 1,50,000 sealed-bid ceiling.
  const legendsLeft = sll2 ? Math.max(0, SLL2_SQUAD.mix.Legend - mine.filter((p) => normCategory(p.auction_category) === "Special").length) : 0;
  const otherPlaces = Math.max(0, target - mine.length - 1);
  const maxSafe = sll2
    ? Math.max(0, Math.min(150000, purseLeft - (Math.min(legendsLeft, otherPlaces) * SLL2_SQUAD.base.Legend + Math.max(0, otherPlaces - legendsLeft) * floor)))
    : Math.max(0, purseLeft - otherPlaces * floor);
  const topUp = Math.max(0, (team.purse_max ?? team.purse_total) - team.purse_total);
  const cats = useMemo(() => {
    const c: Record<string, number> = { "A+": 0, A: 0, B: 0, Special: 0 };
    for (const p of mine) {
      const k = normCategory(p.auction_category) ?? "B";
      c[k] = (c[k] ?? 0) + 1;
    }
    return c;
  }, [mine]);

  return (
    <div className="mx-auto w-full max-w-[1280px] pb-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">
            Plan · <span className="sm:hidden">SLL Season 2</span>
            <span className="hidden sm:inline">{props.leagueName ?? "SLL Season 2"}</span>
          </p>
          <h1 className="mt-1 flex items-center gap-3 text-3xl sm:text-4xl">
            {team.logo_url && <TeamCrest name={team.name} logoUrl={team.logo_url} size={52} />}
            {team.name}
          </h1>
        </div>
        <span className="flex items-center gap-1.5 text-xs text-muted">
          <span className="h-2 w-2 animate-pulse rounded-full bg-up" /> live{synced ? ` · ${new Date(synced).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : ""}
        </span>
      </div>


      {/* Pool analytics + squad builder (Nikhil, 3 Dec 2026); replaces the DreamXII builder. */}
      <PoolAnalytics profileId={props.profileId} team={team.name} />

      {/* Purse cards at the foot of the page (Nikhil, 25 Nov 2026): the squad comes first. */}
      <p className="eyebrow mt-10">Purse &amp; squad on auction night</p>
      <section className="mt-2 grid grid-cols-1 gap-2 lg:grid-cols-[2fr_5fr]">
        <div className="grid grid-cols-2 gap-2">
          <Tile k="Purse left" v={inr(purseLeft)} sub={`of ${inr(team.purse_total)}${topUp ? ` · +${inr(topUp)} top-ups available` : ""}`} strong />
          <Tile k="Max safe bid" v={inr(maxSafe)} sub={`keeps ${Math.max(0, target - mine.length - 1)} slots at ${inr(floor)}`} strong />
        </div>
        {sll2 ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Tile k="Squad" v={`${mine.length}/${SLL2_SQUAD.size}`} sub="rules: squad of 18" compact />
            {(["Legend", "A", "B"] as const).map((c) => {
              const have = cats[c === "Legend" ? "Special" : c] ?? 0;
              // rule 6.1: B fills whatever A leaves open, so its limit moves with the A count
              const max = c === "B" ? SLL2_SQUAD.size - SLL2_SQUAD.mix.Legend - Math.min(cats.A ?? 0, SLL2_SQUAD.mix.A) : SLL2_SQUAD.mix[c];
              return <Tile key={c} k={c} v={`${have}/${SLL2_SQUAD.mix[c]}${c === "B" ? "+" : ""}`} sub={`base ${inr(SLL2_SQUAD.base[c])}`} warn={have > max} compact />;
            })}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            <Tile k="Squad" v={`${mine.length}`} sub={`${R.squadMin}–${R.squadMax}`} compact />
            {(["A+", "A", "B", "Special"] as const).map((c) => (
              <Tile key={c} k={catLabel(c)} v={`${cats[c] ?? 0}`} sub={`max ${R.cap[c]}`} warn={c !== "B" && (cats[c] ?? 0) >= R.cap[c]} compact />
            ))}
          </div>
        )}
      </section>

      <MarkerKey />
    </div>
  );
}
