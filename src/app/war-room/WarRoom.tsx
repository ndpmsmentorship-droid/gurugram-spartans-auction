"use client";

import Image from "next/image";
import usclCrest from "@/app/brand/uscl-crest.png";
import playfulBlack from "@/app/brand/playful-ventures-black.png";

import { useEffect, useMemo, useState, useTransition } from "react";
import { assignPlayer, unassignPlayer, rtmPlayer, setPurse } from "@/app/admin/auction/actions";
import { putUpLot, withdrawLot } from "@/app/admin/auction/live-actions";
import { createClient } from "@/lib/supabase/client";
import { getHall, onHallChange, withHallSales, type HallTeamTotals } from "@/lib/hall-client";
import { PlayerPhoto } from "@/app/register/PlayerCard";
import TeamCrest from "@/app/TeamCrest";
import { catLabel, normCategory, SPI_PENDING, type AuctionCategory } from "@/lib/scout/tier";
import { SEALED_MAX } from "@/lib/auction/sealed-rules";
import { SLL2_RULES, SLL2_U35_MAX, SLL2_OPEN_CAP, SLL2_SQUAD, DEFAULT_RULES, inr, USCL_RETAIN, USCL_OWNER, USCL_AGE_BAND, USCL_PURSE, inAgeBand, bidStep } from "@/lib/auction/rules";
import type { League } from "@/lib/league";
import RoleTags from "@/app/RoleTags";
import type { RoleTag } from "@/lib/auction/role-tags";
import phaseData from "@/data/phase-stats.json";
import cvMap from "@/data/cv-map.json";
import LibraryPanel from "./LibraryPanel";
import { LEAGUE } from "@/lib/league";
import sdllCrest from "@/app/brand/crest.png";
import UsclMatch from "./UsclMatch";
import DecisionCard from "./DecisionCard";
import SquadLayout from "./SquadLayout";
import { rateAll, liveVerdict } from "@/lib/auction/planner";
import { usePlanCalls } from "@/lib/auction/plan-calls";
import { clipsUrl } from "@/lib/scout/clips";
import { rtmState, rtmThreats, RTM_MAX_AGAINST } from "@/lib/auction/rtm";

export type WRTeam = { id: string; name: string; purse_total: number; purse_max?: number | null; logo_url?: string | null; division?: string | null };
export type WRPlayer = {
  id: string;
  full_name: string;
  photo_url: string | null;
  age: number | null;
  primary_role: string | null;
  batting_style: string | null;
  bowling_style: string | null;
  is_keeper: boolean | null;
  auction_category: string | null;
  bat_matches: number | null;
  runs: number | null;
  bat_avg: number | null;
  bat_sr: number | null;
  wickets: number | null;
  economy: number | null;
  bowl_sr: number | null;
  bat_index: number | null;
  bowl_index: number | null;
  overall_index: number | null;
  team_id: string | null;
  sold_price: number | null;
  acquired: string | null;
  rtm_against: string | null;
  is_rejected: boolean | null;
  roleTags?: RoleTag[];
  reg_id?: string | null; // the Season 2 registration (hall sales are matched on it)
  spi?: { score: number; rank: number | null; bat: number | null; bowl: number | null; fld: number | null } | null; // SLL-2 SPI (hall pool)
  u35?: boolean; // SLL-2: under 35 on the cut-off (hall pool), max 2 a squad
};
type Lot = { player_id: string | null; current_bid: number | null; base_price: number | null; leading_team_id: string | null; phase?: string | null; result?: { team_id: string | null; team: string | null; price: number } | null; demo?: { name: string; photo: string | null; cat: string | null } | null };

// ---- player tags ---------------------------------------------------------
type Phase = { balls: number; runs: number; wkts: number; econ: number | null };
type PhaseRow = { team: string; matches: number; pp: Phase; mid: Phase; death: Phase };
const PHASES = phaseData as unknown as { matches: number; bowlers: Record<string, PhaseRow>; top: { pp: string[]; death: string[] } };
const CV = cvMap as Record<string, { batter?: string; bowler?: string }>;

type BowlTag = "Left-arm pace" | "Left-arm spin" | "Right-arm pace" | "Off-spin" | "Leg-spin";
const BOWL_TAGS: BowlTag[] = ["Left-arm pace", "Left-arm spin", "Right-arm pace", "Off-spin", "Leg-spin"];
function bowlTag(style: string | null): BowlTag | null {
  const s = (style ?? "").toLowerCase();
  if (!s || /n\/a|no bowling/.test(s)) return null;
  if (s.includes("left")) return /orthodox|chinaman|spin|slow/.test(s) ? "Left-arm spin" : "Left-arm pace";
  if (/leg|googly|wrist/.test(s)) return "Leg-spin";
  if (/off|spin/.test(s)) return "Off-spin";
  return "Right-arm pace";
}
const isPace = (t: BowlTag | null) => t === "Left-arm pace" || t === "Right-arm pace";
const isSpin = (t: BowlTag | null) => !!t && !isPace(t);

export type Enriched = WRPlayer & {
  cat: AuctionCategory;
  pend: boolean; // no category yet (SPI pending); cat is a B placeholder for the maths
  tag: BowlTag | null;
  lhb: boolean;
  phase: PhaseRow | null;
  starDeath: boolean;
  starPP: boolean;
  deathSpec: boolean;
  ppSpec: boolean;
  clips: string | null;
  doubt: string[];
};

// USCL registrations carry career figures the players typed in themselves, and
// some are clearly not real (500 matches / 20,000 runs / SR 190 / econ 4). These
// checks flag them so the room doesn't overrate a made-up Index.
function doubtful(p: WRPlayer): string[] {
  const why: string[] = [];
  const m = p.bat_matches ?? 0, runs = p.runs ?? 0;
  if (m >= 100 && m % 100 === 0 && runs >= 1000 && runs % 1000 === 0) why.push(`round totals (${m} M, ${runs} runs)`);
  if ((p.bat_sr ?? 0) >= 185 && runs >= 2000) why.push(`SR ${p.bat_sr}`);
  if (p.economy != null && p.economy <= 4.5 && (p.wickets ?? 0) >= 20) why.push(`econ ${p.economy}`);
  if ((p.bat_avg ?? 0) >= 45 && m >= 100) why.push(`avg ${p.bat_avg}`);
  if (runs && m && runs / m > 60) why.push(`${Math.round(runs / m)} runs a match`);
  return why;
}

const cl = (p: { cat: AuctionCategory; pend: boolean }) => (p.pend ? SPI_PENDING : catLabel(p.cat));

export function enrich(p: WRPlayer): Enriched {
  const lib = CV[p.full_name];
  const phase = lib?.bowler ? PHASES.bowlers[lib.bowler] ?? null : null;
  const starDeath = !!lib?.bowler && PHASES.top.death.includes(lib.bowler);
  const starPP = !!lib?.bowler && PHASES.top.pp.includes(lib.bowler);
  const d = phase?.death, pp = phase?.pp;
  return {
    ...p,
    cat: normCategory(p.auction_category) ?? "B",
    pend: !normCategory(p.auction_category),
    tag: bowlTag(p.bowling_style),
    lhb: /left/i.test(p.batting_style ?? ""),
    phase,
    starDeath,
    starPP,
    deathSpec: starDeath || (!!d && d.balls >= 12 && (d.econ ?? 99) <= 8.5),
    ppSpec: starPP || (!!pp && pp.balls >= 18 && (pp.econ ?? 99) <= 7),
    clips: clipsUrl(p.full_name),
    doubt: LEAGUE === "uscl" ? doubtful(p) : [],
  };
}

// ---- squad needs -----------------------------------------------------------
type Need = { key: string; q: string; label: string; target: number; test: (p: Enriched) => boolean; rank: (a: Enriched, b: Enriched) => number };
// SLL-2 ranks on the hall SPI (every player in the locked pool has one; 18 Dec 2026): overall = SPI score, batting /
// bowling = its batting / bowling parts. Other leagues keep the portal index.
const idxOf = (p: Enriched, k: "bat_index" | "bowl_index" | "overall_index") =>
  p.spi ? (k === "overall_index" ? p.spi.score / 10 : k === "bat_index" ? p.spi.bat : p.spi.bowl) ?? -1 : p[k] ?? -1;
const byIdx = (k: "bat_index" | "bowl_index" | "overall_index") => (a: Enriched, b: Enriched) => idxOf(b, k) - idxOf(a, k);
const byPhase = (ph: "death" | "pp") => (a: Enriched, b: Enriched) =>
  (a.phase?.[ph]?.econ ?? 99) - (b.phase?.[ph]?.econ ?? 99) || (b.bowl_index ?? -1) - (a.bowl_index ?? -1);
const NEEDS: Need[] = [
  { key: "death", q: "death bowlers", label: "Death bowlers", target: 2, test: (p) => p.deathSpec, rank: byPhase("death") },
  { key: "pp", q: "powerplay bowlers", label: "Powerplay bowlers", target: 2, test: (p) => p.ppSpec, rank: byPhase("pp") },
  { key: "pace", q: "pacers", label: "Pace bowlers", target: 4, test: (p) => isPace(p.tag), rank: byIdx("bowl_index") },
  { key: "spin", q: "spinners", label: "Spinners", target: 3, test: (p) => isSpin(p.tag), rank: byIdx("bowl_index") },
  { key: "left", q: "left arm bowlers", label: "Left-arm bowlers", target: 2, test: (p) => p.tag === "Left-arm pace" || p.tag === "Left-arm spin", rank: byIdx("bowl_index") },
  { key: "wk", q: "keepers", label: "Wicket-keepers", target: 2, test: (p) => !!p.is_keeper || /keep/i.test(p.primary_role ?? ""), rank: byIdx("bat_index") },
  { key: "lhb", q: "left hand bats", label: "Left-hand bats", target: 2, test: (p) => p.lhb, rank: byIdx("bat_index") },
  { key: "hit", q: "power hitters", label: "Power hitters (SR 150+)", target: 3, test: (p) => (p.bat_sr ?? 0) >= 150 && (p.runs ?? 0) >= 1000, rank: (a, b) => (b.bat_sr ?? 0) - (a.bat_sr ?? 0) },
];

// ---- smart pool search ------------------------------------------------------
// Plain words → filters: "left arm spinners", "keeper A under 32", "death econ<7",
// "lefty bat sr 150+", "affordable B pacers". Whatever isn't understood is
// matched against the name, so typing a name still works.
type QF = { label: string; test: (p: Enriched) => boolean };
const QUERY_RULES: [RegExp, QF][] = [
  [/\b(left[- ]?arm|sla|lefty?)\s*(orthodox\s*)?(spin(ners?)?|spinner|slow|orthodox|chinaman)\b/, { label: "Left-arm spin", test: (p) => p.tag === "Left-arm spin" }],
  [/\b(left[- ]?arm|lefty?)\s*(pace|pacers?|seam(ers?)?|fast|quicks?|medium)\b/, { label: "Left-arm pace", test: (p) => p.tag === "Left-arm pace" }],
  [/\b(right[- ]?arm)\s*(pace|pacers?|seam(ers?)?|fast|quicks?|medium)\b/, { label: "Right-arm pace", test: (p) => p.tag === "Right-arm pace" }],
  [/\b(off[- ]?spin(ners?)?|off[- ]?break|finger spin(ners?)?)\b/, { label: "Off-spin", test: (p) => p.tag === "Off-spin" }],
  [/\b(leg[- ]?spin(ners?)?|leggies?|wrist[- ]?spin(ners?)?|googly)\b/, { label: "Leg-spin", test: (p) => p.tag === "Leg-spin" }],
  [/\b(left[- ]?hand(ed)?|lhb|lefty|left)\s*(bat(ters?|sman|smen|s)?|hitters?|openers?)\b|\blhb\b/, { label: "Left-hand bat", test: (p) => p.lhb }],
  [/\bleft[- ]?arm(ers?)?(\s*bowlers?)?\b/, { label: "Left-arm bowler", test: (p) => p.tag === "Left-arm pace" || p.tag === "Left-arm spin" }],
  [/\b(pacers?|pace|seamers?|seam|fast bowlers?|quicks?|fast)\b/, { label: "Pace", test: (p) => isPace(p.tag) }],
  [/\b(spinners?|spin)\b/, { label: "Spin", test: (p) => isSpin(p.tag) }],
  [/\b(wicket[- ]?keepers?|keepers?|wk|wks|keeping)\b/, { label: "Keeper", test: (p) => !!p.is_keeper || /keep/i.test(p.primary_role ?? "") }],
  [/\b(death( overs?| bowlers?)?|finisher bowlers?|end overs)\b/, { label: "Death", test: (p) => p.starDeath || p.deathSpec }],
  [/\b(power ?play|pp|new[- ]ball|opening bowlers?)\b/, { label: "Powerplay", test: (p) => p.starPP || p.ppSpec }],
  [/\b(power[- ]?hitters?|big hitters?|hitters?|finishers?|six hitters?)\b/, { label: "Power hitter", test: (p) => (p.bat_sr ?? 0) >= 150 && (p.runs ?? 0) >= 1000 }],
  [/\b(all[- ]?rounders?|ar)\b/, { label: "All-rounder", test: (p) => /all/i.test(p.primary_role ?? "") }],
  [/\b(bat(ters?|sman|smen)|batting)\b/, { label: "Batter", test: (p) => /bat/i.test(p.primary_role ?? "") || (p.runs ?? 0) >= 2000 }],
  [/\b(bowlers?|bowling)\b/, { label: "Bowler", test: (p) => !!p.tag }],
  [/\b(clips?|videos?|footage)\b/, { label: "Has clips", test: (p) => !!p.clips }],
  [/\b(age[- ]?band|31[- ]?34)\b/, { label: "Age 31–34", test: (p) => inAgeBand(p.age) }],
  [/\b(legends?|special)\b/, { label: "Legend", test: (p) => p.cat === "Special" }],
  [/(^|\s)(a\+|a plus|aplus)(?=\s|$)/, { label: "A+", test: (p) => p.cat === "A+" }],
  [/\b(cat(egory)?\s*a|a cat(egory)?)\b|(^|\s)a(?=\s|$)/, { label: "A", test: (p) => p.cat === "A" }],
  [/\b(cat(egory)?\s*b|b cat(egory)?)\b|(^|\s)b(?=\s|$)/, { label: "B", test: (p) => p.cat === "B" }],
];
const STOP = /\b(show|me|all|the|any|players?|options?|remaining|available|left over|who|with|and|or|good|best|top|list|of|in|for|guys?|need|want|find|get|some|bowl(ers|ing)?|s)\b/g;
const NUM_RULES: [RegExp, (n: number, op: string) => QF][] = [
  [/\b(?:under|below|less than|<|u)\s*(\d{2})\b(?!\s*(sr|strike|avg|econ))|\bage\s*(<|under|below)\s*(\d{2})\b/, (n) => ({ label: `age < ${n}`, test: (p) => p.age != null && p.age < n })],
  [/\b(?:over|above|older than)\s*(\d{2})\b|\bage\s*(>|over|above)\s*(\d{2})\b/, (n) => ({ label: `age > ${n}`, test: (p) => p.age != null && p.age > n })],
  [/\b(?:econ(?:omy)?|eco|er)\s*(?:<|under|below|less than|upto|up to)?\s*(\d+(?:\.\d+)?)\b/, (n) => ({ label: `econ ≤ ${n}`, test: (p) => p.economy != null && p.economy <= n })],
  [/\b(?:sr|strike ?rate)\s*(?:>|over|above|more than)?\s*(\d{2,3})\+?|(\d{2,3})\+?\s*(?:sr|strike ?rate)\b/, (n) => ({ label: `SR ≥ ${n}`, test: (p) => (p.bat_sr ?? 0) >= n })],
  [/\b(?:avg|average)\s*(?:>|over|above|more than)?\s*(\d{1,3})\+?|(\d{1,3})\+?\s*(?:avg|average)\b/, (n) => ({ label: `avg ≥ ${n}`, test: (p) => (p.bat_avg ?? 0) >= n })],
  [/\b(?:index|idx)\s*(?:>|over|above)?\s*(\d{1,3})\b/, (n) => ({ label: `index ≥ ${n}`, test: (p) => (p.overall_index ?? 0) >= n })],
  [/\b(?:wkts?|wickets?)\s*(?:>|over|above)?\s*(\d{1,4})\+?|(\d{1,4})\+?\s*(?:wkts?|wickets?)\b/, (n) => ({ label: `wkts ≥ ${n}`, test: (p) => (p.wickets ?? 0) >= n })],
];
export function parsePoolQuery(raw: string): { filters: QF[]; name: string; afford: boolean; wish: boolean } {
  let t = ` ${raw.toLowerCase().replace(/[’'`]/g, "").replace(/\s+/g, " ")} `;
  const filters: QF[] = [];
  let afford = false, wish = false;
  if (/\b(affordable|can afford|within budget|in budget|cheap)\b/.test(t)) { afford = true; t = t.replace(/\b(affordable|can afford|within budget|in budget|cheap)\b/g, " "); }
  if (/\b(wish ?list|shortlist(ed)?|starred)\b/.test(t)) { wish = true; t = t.replace(/\b(wish ?list|shortlist(ed)?|starred)\b/g, " "); }
  for (const [re, make] of NUM_RULES) {
    const m = t.match(re);
    if (!m) continue;
    const n = Number(m.slice(1).find((x) => x && /^\d/.test(x)));
    if (Number.isFinite(n)) { filters.push(make(n, "")); t = t.replace(m[0], " "); }
  }
  for (const [re, f] of QUERY_RULES) {
    const m = t.match(re);
    if (!m) continue;
    // "left arm spin" must not also count as "spin" / "left-arm bowler"
    if (!filters.some((x) => x.label === f.label)) filters.push(f);
    t = t.replace(m[0], " ");
  }
  const name = t.replace(STOP, " ").replace(/[^a-z .]/g, " ").replace(/\s+/g, " ").trim();
  return { filters, name, afford, wish };
}
// SLL-2 has no category above A (Nikhil, 9 Dec 2026); only the USCL demo keeps A+.
const SEARCH_EXAMPLES = ["left arm spinners", "death bowlers econ 7", "keeper under 32", "lefty bat sr 150", "affordable B pacers", LEAGUE === "uscl" ? "A+ all rounders" : "A all rounders"];

// SLL-2 rules for the War Room (18 Dec 2026: the live page still showed Season 1 numbers — 16–25, A 8, B 13).
const R = LEAGUE === "sdll" ? SLL2_RULES : DEFAULT_RULES;

export default function WarRoom(props: {
  league: League;
  leagueName: string;
  seasonId: string;
  myTeamId: string;
  canSwitch: boolean;
  canRecord?: boolean;
  profileId: string;
  teams: WRTeam[];
  players: WRPlayer[];
  initialLot: Lot;
  /** the portal's AI scout reads the War Room through this */
  onSnapshot?: (read: () => string) => void;
}) {
  const [players, setPlayers] = useState(props.players);
  // purses change mid-auction (top-ups), so teams are live state too
  const [teams, setTeams] = useState(props.teams);
  const teamIds = useMemo(() => props.teams.map((t) => t.id), [props.teams]);
  const [lot, setLot] = useState<Lot>(props.initialLot);
  const [myTeamId, setMyTeamId] = useState(props.myTeamId);
  const [synced, setSynced] = useState<number | null>(null);
  // SLL-2: each franchise as the hall counts it (retained players, owners and top-up included); null when the hall is off.
  const [hallTeams, setHallTeams] = useState<Map<string, HallTeamTotals> | null>(null);

  // Live: realtime for speed, a 5 s poll as the safety net for venue wifi.
  useEffect(() => {
    const sb = createClient();
    let alive = true;
    const pull = async () => {
      const ids = teamIds;
      const [sold, lotRow, purses, hall] = await Promise.all([
        sb.from("scout_players").select("id, team_id, sold_price, acquired, rtm_against").not("team_id", "is", null),
        sb.from("auction_lot").select("player_id, status, current_bid, base_price, leading_team_id").eq("season_id", props.seasonId).maybeSingle(),
        sb.from("teams").select("id, purse_total, purse_max").in("id", ids),
        getHall(),   // sales made in the auction hall on the organiser's laptop (src/lib/hall.ts)
      ]);
      if (!alive) return;
      // SLL-2 trusts the hall for sales, the lot and team totals (18 Dec 2026): the database still holds Season 1 /
      // test sales and a test lot. With the hall off, only retained players and owners show on teams.
      const sdll = props.league === "sdll";
      if (sdll) {
        const ht = hall?.teams?.length ? new Map(hall.teams.map((t) => [t.team_id, t])) : null;
        setHallTeams(ht);
        if (ht) setTeams((ts) => ts.map((t) => { const h = ht.get(t.id); return h?.purse != null && h.purse !== t.purse_total ? { ...t, purse_total: h.purse } : t; }));
        const hl = hall?.lot;
        const lotId = hl?.reg ? props.players.find((p) => p.reg_id === hl.reg)?.id ?? null : null;
        setLot({ player_id: lotId, current_bid: hl?.bid ?? null, base_price: null, leading_team_id: hl?.leader_team_id ?? null, phase: hl?.phase ?? null, result: hl?.result ?? null, demo: hl?.demo ? { name: hl.name ?? "Sample player", photo: hl.photo ?? null, cat: hl.cat ?? null } : null });
      }
      if (purses.data && !(sdll && hall?.teams?.length)) {
        const pm = new Map((purses.data as unknown as { id: string; purse_total: number; purse_max: number | null }[]).map((r) => [r.id, r]));
        setTeams((ts) => ts.map((t) => {
          const r = pm.get(t.id);
          return r && (Number(r.purse_total) !== t.purse_total || r.purse_max !== t.purse_max) ? { ...t, purse_total: Number(r.purse_total), purse_max: r.purse_max } : t;
        }));
      }
      // SLL-2 squads come from the page and the hall alone (20 Dec 2026): a slow database read no longer holds them back,
      // and a failed hall read keeps the squads as they were instead of wiping tonight's sales.
      if (sdll ? !!hall : sold.data) {
        type SoldRow = { id: string; team_id: string; sold_price: number; acquired: string; rtm_against: string | null };
        const base = sdll
          ? (props.players.filter((p) => p.team_id).map((p) => ({ id: p.id, team_id: p.team_id, sold_price: p.sold_price, acquired: p.acquired, rtm_against: null })) as unknown as SoldRow[])
          : (sold.data as unknown as SoldRow[]);
        const rows = withHallSales(base, props.players, hall, { acquired: "auction", rtm_against: null });
        const m = new Map(rows.map((r) => [r.id, r]));
        setPlayers((ps) =>
          ps.map((p) => {
            const s = m.get(p.id);
            const next = { team_id: s?.team_id ?? null, sold_price: s?.sold_price ?? null, acquired: s?.acquired ?? null, rtm_against: s?.rtm_against ?? null };
            return p.team_id === next.team_id && p.sold_price === next.sold_price && p.acquired === next.acquired && p.rtm_against === next.rtm_against ? p : { ...p, ...next };
          })
        );
      }
      const l = lotRow.data as (Lot & { status: string }) | null;
      if (l && !sdll) setLot({ player_id: l.status === "live" ? l.player_id : null, current_bid: l.current_bid, base_price: l.base_price, leading_team_id: l.leading_team_id });
      setSynced(Date.now());
    };
    const id = setInterval(pull, 5000);
    const offHall = onHallChange(() => void pull()); // the hall changed: fetch now, not at the next poll
    const ch = sb
      .channel("war-room")
      .on("postgres_changes", { event: "*", schema: "public", table: "auction_lot" }, () => pull())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "scout_players" }, () => pull())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "teams" }, () => pull())
      .subscribe();
    return () => {
      alive = false;
      clearInterval(id);
      offHall();
      sb.removeChannel(ch);
    };
  }, [props.seasonId, teamIds]);

  const all = useMemo(() => players.map(enrich), [players]);
  const byId = useMemo(() => new Map(all.map((p) => [p.id, p])), [all]);
  const available = useMemo(() => all.filter((p) => !p.team_id), [all]);

  // Every team's purse and category counts — powers "who can still bid".
  const teamState = useMemo(() => {
    const m = new Map<string, { spent: number; size: number; band: number; u35: number; cats: Record<AuctionCategory, number> }>();
    for (const t of teams) m.set(t.id, { spent: 0, size: 0, band: 0, u35: 0, cats: { "A+": 0, A: 0, B: 0, Special: 0 } });
    for (const p of all) {
      const s = p.team_id ? m.get(p.team_id) : null;
      if (!s) continue;
      s.spent += p.sold_price ?? 0;
      s.size += 1;
      if (inAgeBand(p.age)) s.band += 1;
      if (p.u35) s.u35 += 1;
      s.cats[p.cat] += 1;
    }
    // The hall's own count wins when it is running: it holds every retained player and owner, and every sale.
    if (hallTeams) for (const [id, h] of hallTeams) {
      const s = m.get(id);
      if (!s) continue;
      s.spent = h.spent; s.size = h.count; s.u35 = h.u35;
      s.cats = { "A+": 0, A: h.A, B: h.B, Special: h.L };
    }
    return m;
  }, [all, teams, hallTeams]);

  const myTeam = teams.find((t) => t.id === myTeamId)!;
  const mine = all.filter((p) => p.team_id === myTeamId);
  const me = teamState.get(myTeamId)!;
  const purseLeft = myTeam.purse_total - me.spent;
  const stillNeed = Math.max(0, R.squadMin - me.size);

  // Can this squad still buy a player of this category (and age)? USCL rulebook:
  // only squad size (max 20) and the 31–34 age band (max 3) limit buying — the
  // category mixes apply to the match-day XII.
  function catRoom(state: { cats: Record<AuctionCategory, number>; size: number; band?: number; u35?: number }, cat: AuctionCategory, age?: number | null, u35?: boolean): boolean {
    if (state.size >= R.squadMax) return false;
    if (props.league === "uscl") return !(inAgeBand(age) && (state.band ?? 0) >= USCL_AGE_BAND.buyMax);
    if (props.league === "sdll") {
      // SLL-2 (hall cannotBuy): max 6 A, exactly 2 Legends (keep places for them), max 2 under 35.
      if (cat === "A" && state.cats.A >= R.cap.A) return false;
      if (cat === "Special" && state.cats.Special >= R.cap.Special) return false;
      if (Math.max(0, R.cap.Special - state.cats.Special - (cat === "Special" ? 1 : 0)) > R.squadMax - state.size - 1) return false;
      if (u35 && (state.u35 ?? 0) >= SLL2_U35_MAX) return false;
      return true;
    }
    return state.cats[cat] < R.cap[cat];
  }
  // Highest we can pay for one player and still fill the minimum squad at B base.
  // SLL-2 (hall maxBidFor): money left less the cheapest way to fill every other open place — 15,000 pts a Legend
  // still needed, 20,000 pts any other — never above the 1,50,000 pts sealed-bid ceiling.
  const maxFor = (s: { size: number; cats: Record<AuctionCategory, number> }, left: number, cat: AuctionCategory) => {
    const after = Math.max(0, R.squadMax - s.size - 1);
    const leg = Math.min(after, Math.max(0, R.cap.Special - s.cats.Special - (cat === "Special" ? 1 : 0)));
    return Math.max(0, Math.min(R.maxBid, left - leg * R.base.Special - (after - leg) * R.base.B));
  };
  const maxSafe = props.league === "sdll" ? maxFor(me, purseLeft, "B") : Math.max(0, purseLeft - Math.max(0, stillNeed - 1) * R.base.B);
  const maxForCat = (cat: AuctionCategory) => (props.league === "sdll" ? maxFor(me, purseLeft, cat) : maxSafe);
  const affordable = (p: Enriched) => R.base[p.cat] <= maxForCat(p.cat) && catRoom(me, p.cat, p.age, p.u35);
  // Top-ups not yet taken (rulebook: 50K pts + 25K pts, recorded by the admin).
  const topUpsLeft = Math.max(0, (myTeam.purse_max ?? myTeam.purse_total) - myTeam.purse_total);
  // SLL-2 max bid, the hall rule (hall/lib/rules.mjs maxBidFor): money left less the cheapest way to fill every
  // other open place of the 18 (15,000 pts a Legend still needed, 20,000 pts any other), never above the
  // 1,50,000 pts sealed-bid ceiling.
  const sllPlaces = Math.max(0, SLL2_SQUAD.size - me.size);
  const sllLegendsNeed = Math.max(0, SLL2_SQUAD.mix.Legend - me.cats.Special);
  const sllReserve = Math.min(sllLegendsNeed, Math.max(0, sllPlaces - 1)) * SLL2_SQUAD.base.Legend + Math.max(0, sllPlaces - 1 - sllLegendsNeed) * SLL2_SQUAD.base.B;
  const sllMaxBid = sllPlaces ? Math.max(0, Math.min(SEALED_MAX, purseLeft - sllReserve)) : 0;

  const needs = NEEDS.map((n) => {
    const have = mine.filter(n.test).length;
    const fit = available.filter(n.test);
    const canBuy = fit.filter(affordable);
    const picks = have >= n.target ? [] : canBuy.slice().sort(n.rank).slice(0, 5);
    return { ...n, have, picks, left: fit.length, canBuy: canBuy.length };
  });

  // ---- auction pad: one person calls up the player and records the sale ----
  const [viewId, setViewId] = useState<string | null>(null); // profile sheet

  // ---- wishlist: this login's own marks (player_marks, RLS = own rows only) ----
  const [wish, setWish] = useState<Set<string>>(new Set());
  useEffect(() => {
    let alive = true;
    createClient()
      .from("player_marks")
      .select("player_id")
      .then(({ data }) => {
        if (alive && data) setWish(new Set((data as { player_id: string }[]).map((r) => r.player_id)));
      });
    return () => {
      alive = false;
    };
  }, []);
  function toggleWish(id: string) {
    const on = !wish.has(id);
    setWish((s) => {
      const n = new Set(s);
      if (on) n.add(id);
      else n.delete(id);
      return n;
    });
    const sb = createClient() as unknown as { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any
    const q = on
      ? sb.from("player_marks").insert({ marker_profile_id: props.profileId, player_id: id })
      : sb.from("player_marks").delete().eq("marker_profile_id", props.profileId).eq("player_id", id);
    q.then(({ error }: { error: unknown }) => {
      if (error)
        setWish((s) => {
          const n = new Set(s);
          if (on) n.delete(id);
          else n.add(id);
          return n;
        });
    });
  }
  const star = (id: string, className = "") => (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); toggleWish(id); }}
      aria-label={wish.has(id) ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={wish.has(id)}
      className={`shrink-0 text-xl leading-none transition ${wish.has(id) ? "text-gold" : "text-line2 hover:text-gold"} ${className}`}
    >
      {wish.has(id) ? "★" : "☆"}
    </button>
  );
  const [padId, setPadId] = useState<string | null>(null);
  const [padQ, setPadQ] = useState("");
  const [padTeam, setPadTeam] = useState(props.myTeamId);
  const [padPrice, setPadPrice] = useState(0);
  // USCL owners can declare owner picks / retentions on the day, at fixed prices.
  const [padKind, setPadKind] = useState<"auction" | "owner" | "retained">("auction");
  const [padMsg, setPadMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [lastSale, setLastSale] = useState<{ id: string; name: string; teamId: string; price: number; kind: "auction" | "owner" | "retained" } | null>(null);
  const [saving, startSave] = useTransition();
  const padMatches = useMemo(() => {
    const words = padQ.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return available.filter((p) => words.every((w) => p.full_name.toLowerCase().includes(w))).sort(byIdx("overall_index")).slice(0, 6);
  }, [padQ, available]);
  const teamName = (id: string | null | undefined) => teams.find((t) => t.id === id)?.name ?? "—";
  const patch = (id: string, v: Partial<WRPlayer>) => setPlayers((ps) => ps.map((p) => (p.id === id ? { ...p, ...v } : p)));

  // Mirror the pad onto the live board's "on the block" (auctioneer logins only;
  // for anyone else these quietly fail and the pad works on its own).
  const boardShow = (id: string) => void withdrawLot().then(() => putUpLot(id)).catch(() => {});
  const boardClear = () => void withdrawLot().catch(() => {});

  function callUp(p: Enriched) {
    boardShow(p.id);
    setPadId(p.id);
    setPadQ("");
    setPadTeam(myTeamId);
    setPadPrice(R.base[p.cat]);
    setPadKind("auction");
    setPadMsg(null);
  }
  function sell() {
    const p = padId ? byId.get(padId) : null;
    if (!p) return;
    const price = padPrice, teamId = padTeam, kind = padKind;
    const prev = { team_id: p.team_id, sold_price: p.sold_price, acquired: p.acquired };
    patch(p.id, { team_id: teamId, sold_price: price, acquired: kind });
    setPadId(null);
    boardClear();
    startSave(async () => {
      const r = await assignPlayer(p.id, teamId, price, kind);
      if (r?.error) {
        patch(p.id, prev);
        setPadId(p.id);
        setPadMsg({ text: r.error, bad: true });
      } else {
        setLastSale({ id: p.id, name: p.full_name, teamId, price, kind });
        setPadMsg({ text: `${p.full_name} → ${teamName(teamId)} · ${inr(price)}${kind === "auction" ? "" : kind === "owner" ? " · owner pick" : " · retained"}` });
      }
    });
  }
  // Purse top-up (rulebook: optional 50,000 pts and 25,000 pts during the auction).
  // No default team: a stray tap must not top up anyone (it once landed on Spartans).
  const [topTeam, setTopTeam] = useState("");
  // Which of the two top-ups (50K pts, 25K pts) a team has taken, from its purse over the start.
  const topUpsTaken = (t: WRTeam) => {
    const extra = Math.max(0, t.purse_total - USCL_PURSE.start);
    return { 50000: extra === 50000 || extra === 75000, 25000: extra === 25000 || extra === 75000 } as Record<number, boolean>;
  };
  function topUp(teamId: string, amount: number) {
    const t = teams.find((x) => x.id === teamId);
    if (!t) return;
    const verb = amount > 0 ? `Top up ${t.name} by ${inr(amount)}` : `Remove ${t.name}'s ${inr(-amount)} top-up`;
    if (!window.confirm(`${verb}?`)) return;
    const total = t.purse_total + amount;
    setTeams((ts) => ts.map((x) => (x.id === teamId ? { ...x, purse_total: total } : x)));
    startSave(async () => {
      const r = await setPurse(teamId, total);
      if (r?.error) {
        setTeams((ts) => ts.map((x) => (x.id === teamId ? { ...x, purse_total: t.purse_total } : x)));
        setPadMsg({ text: r.error, bad: true });
      } else setPadMsg({ text: `${amount > 0 ? `${t.name} topped up ${inr(amount)}` : `${t.name}: ${inr(-amount)} top-up removed`} → purse ${inr(total)}` });
    });
  }

  function undoLast() {
    const s = lastSale;
    if (!s) return;
    patch(s.id, { team_id: null, sold_price: null, acquired: null, rtm_against: null });
    startSave(async () => {
      const r = await unassignPlayer(s.id);
      if (r?.error) setPadMsg({ text: r.error, bad: true });
      else {
        setLastSale(null);
        setPadId(s.id);
        setPadMsg({ text: `Undone — ${s.name} is back on the block` });
      }
    });
  }
  // USCL RTM (Owners & Retention Rules, RTM 2.1–2.2): a franchise calls its RTM →
  // the winning team may raise its bid once → the RTM team matches that revised
  // bid (player moves to them) or declines (player stays with the winner at the
  // revised bid). Only a match counts against the one RTM / the two-per-team cap.
  const [rtmCall, setRtmCall] = useState<{ fid: string; price: number } | null>(null);
  function rtmMatched() {
    const s = lastSale, c = rtmCall;
    if (!s || !c) return;
    startSave(async () => {
      const r = await rtmPlayer(s.id, c.fid, c.price);
      if (r?.error) setPadMsg({ text: r.error, bad: true });
      else {
        patch(s.id, { team_id: c.fid, sold_price: c.price, acquired: "rtm", rtm_against: s.teamId });
        setLastSale(null);
        setRtmCall(null);
        setPadMsg({ text: `RTM matched: ${s.name} → ${teamName(c.fid)} · ${inr(c.price)}` });
      }
    });
  }
  function rtmDeclined() {
    const s = lastSale, c = rtmCall;
    if (!s || !c) return;
    startSave(async () => {
      const r = c.price === s.price ? null : await assignPlayer(s.id, s.teamId, c.price, "auction");
      if (r?.error) setPadMsg({ text: r.error, bad: true });
      else {
        patch(s.id, { sold_price: c.price });
        setLastSale({ ...s, price: c.price });
        setRtmCall(null);
        setPadMsg({ text: `RTM declined by ${teamName(c.fid)}: ${s.name} stays with ${teamName(s.teamId)} · ${inr(c.price)}` });
      }
    });
  }

  const onBlock = (padId ? byId.get(padId) ?? null : null) ?? (lot.player_id ? byId.get(lot.player_id) ?? null : null);
  // The big number: the pad's running price while Nikhil works the pad; else the
  // live lot, but only if the lot is this same player (it can be stale).
  const lotIsThis = !!onBlock && lot.player_id === onBlock.id;
  const padLive = !!onBlock && padId === onBlock.id;
  const bidIsBase = padLive ? padPrice <= R.base[onBlock!.cat] : !(lotIsThis && lot.current_bid != null);
  const bid = !onBlock ? 0 : padLive ? padPrice || R.base[onBlock.cat] : lotIsThis ? lot.current_bid ?? lot.base_price ?? R.base[onBlock.cat] : R.base[onBlock.cat];
  const nextBid = padLive || bidIsBase ? bid : Math.min(bid + bidStep(onBlock?.cat, R), props.league === "sdll" && bid < SLL2_OPEN_CAP ? SLL2_OPEN_CAP : Infinity);
  const rivals = onBlock
    ? teams
        .filter((t) => t.id !== myTeamId)
        .map((t) => ({ t, s: teamState.get(t.id)! }))
        .filter(({ t, s }) => t.purse_total - s.spent >= nextBid && catRoom(s, onBlock.cat, onBlock.age, onBlock.u35))
        .sort((a, b) => b.t.purse_total - b.s.spent - (a.t.purse_total - a.s.spent))
    : [];
  const alternatives = onBlock
    ? available
        .filter((p) => p.id !== onBlock.id && (onBlock.tag ? p.tag === onBlock.tag : p.primary_role === onBlock.primary_role) && affordable(p))
        .sort(byIdx("overall_index"))
        .slice(0, 3)
    : [];
  // What the AI scout sees: built only when an owner asks, from the same live
  // numbers as the tiles above. The pool is trimmed to the best 150 still available.
  const aiSnapshot = () => {
    const n = (v: number | null | undefined) => (v == null ? "-" : String(Math.round(v * 10) / 10));
    const row = (p: Enriched) =>
      [p.full_name, cl(p), p.primary_role ?? "-", p.batting_style ?? "-", p.tag ?? p.bowling_style ?? "-",
       `idx ${n(p.overall_index)} (bat ${n(p.bat_index)}, bowl ${n(p.bowl_index)})`,
       `${p.bat_matches ?? 0}m ${p.runs ?? 0}r avg ${n(p.bat_avg)} sr ${n(p.bat_sr)}`,
       `${p.wickets ?? 0}w econ ${n(p.economy)}`,
       [p.deathSpec && "death", p.ppSpec && "powerplay", p.is_keeper && "keeper"].filter(Boolean).join("/") || "",
       affordable(p) ? `base ${inr(R.base[p.cat])}` : "can't buy (no place left for his category, or over our max bid)",
       wish.has(p.id) ? "★ wishlist" : ""].filter(Boolean).join(" | ");
    const cats = (Object.keys(R.cap) as AuctionCategory[]).map((c) => `${catLabel(c)} ${me.cats[c]}/${R.cap[c]} (base ${inr(R.base[c])})`).join(", ");
    const pool = available.slice().sort(byIdx("overall_index")).slice(0, 150);
    return [
      `Team: ${myTeam.name}. Purse left ${inr(purseLeft)} of ${inr(myTeam.purse_total)}; top-up still available ${inr(topUpsLeft)}. Max bid now ${inr(sllMaxBid)} (SLL-2 rules: squad of 18 with exactly 2 Legends; keeps ${Math.max(0, sllPlaces - 1)} places at base, 15,000 pts a Legend and 20,000 pts any other; open bidding stops at 75,000 pts, sealed bids up to 1,50,000 pts).`,
      props.league === "sdll"
        ? `Squad ${me.size} of exactly ${R.squadMax}: Category A ${me.cats.A}/${R.cap.A} max, Legends ${me.cats.Special}/${R.cap.Special} exactly, under 35 ${me.u35}/${SLL2_U35_MAX} max, the rest Category B. Base A ${inr(R.base.A)}, B ${inr(R.base.B)}, Legend ${inr(R.base.Special)}; open bidding stops at ${inr(SLL2_OPEN_CAP)}, then one sealed bid up to ${inr(R.maxBid)}.`
        : `Squad ${me.size} (min ${R.squadMin}, max ${R.squadMax}). Category slots: ${cats}.`,
      `Our squad:\n${mine.map((p) => `- ${p.full_name} | ${cl(p)} | ${p.primary_role ?? "-"} | ${inr(p.sold_price ?? 0)}`).join("\n") || "- none yet"}`,
      `Squad gaps:\n${needs.map((x) => `- ${x.label}: have ${x.have} of ${x.target}${x.picks.length ? `; best affordable: ${x.picks.map((p) => p.full_name).join(", ")}` : ""}`).join("\n")}`,
      onBlock
        ? `On the block: ${onBlock.full_name} (${cl(onBlock)}). Current bid ${inr(bid)}, next bid ${inr(nextBid)}${lot.leading_team_id ? `, leading: ${teams.find((t) => t.id === lot.leading_team_id)?.name ?? "?"}` : ""}. Rivals who can still afford him: ${rivals.map(({ t, s }) => `${t.name} (${inr(t.purse_total - s.spent)} left)`).join(", ") || "none"}. Similar affordable alternatives: ${alternatives.map((p) => p.full_name).join(", ") || "none"}.\n${row(onBlock)}`
        : "No player on the block right now.",
      `Wishlist: ${all.filter((p) => wish.has(p.id)).map((p) => `${p.full_name}${p.team_id ? " (gone)" : ""}`).join(", ") || "empty"}`,
      `Available pool, best ${pool.length} of ${available.length} by overall index (name | category | role | bat | bowl | index | batting | bowling | specialist | price | note):\n${pool.map(row).join("\n")}`,
    ].join("\n\n");
  };
  const { onSnapshot } = props;
  useEffect(() => {
    onSnapshot?.(aiSnapshot);
  });

  // USCL Right to Match: who can still take a player off us after the hammer.
  const rtm = useMemo(() => rtmState(teams, all), [teams, all]);
  const rtmAgainstUs = rtm.against.get(myTeamId) ?? 0;
  const iHoldRtm = rtm.holders.has(myTeamId) && !rtm.holders.get(myTeamId);
  const threats = rtmThreats(rtm, myTeamId)
    .map((id) => ({ t: teams.find((t) => t.id === id)!, left: (teams.find((t) => t.id === id)?.purse_total ?? 0) - (teamState.get(id)?.spent ?? 0) }))
    .sort((a, b) => b.left - a.left);
  const lostToRtm = all.filter((p) => p.rtm_against === myTeamId && p.acquired === "rtm");
  const fills = onBlock ? needs.filter((n) => n.have < n.target && n.test(onBlock)).map((n) => n.label) : [];

  // ---- live verdict: the planner's view of the player on the block ----
  const { going, rejected } = usePlanCalls(props.profileId);
  const planRules = { squadMin: R.squadMin, squadMax: R.squadMax, maxBid: R.maxBid, base: R.base, cap: R.cap };
  const rated = useMemo(() => rateAll(all.map((p) => ({ ...p, cat: p.cat })), planRules), [all]); // eslint-disable-line react-hooks/exhaustive-deps
  const ratedById = useMemo(() => new Map(rated.map((p) => [p.id, p])), [rated]);
  const verdict = useMemo(() => {
    const p = onBlock ? ratedById.get(onBlock.id) : null;
    if (!p || p.team_id) return null;
    const rivalCaps = rivals.map(({ t, s }) => props.league === "sdll" ? maxFor(s, t.purse_total - s.spent, onBlock!.cat) : Math.max(0, t.purse_total - s.spent - Math.max(0, R.squadMin - s.size - 1) * R.base.B));
    return {
      p,
      v: liveVerdict(
        p,
        nextBid,
        { rated, mine: rated.filter((r) => r.team_id === myTeamId), purseLeft, rules: planRules, going, rejected },
        { maxSafe: maxForCat(onBlock!.cat), slotOpen: catRoom(me, onBlock!.cat, onBlock!.age, onBlock!.u35), gaps: fills, rivalCaps },
      ),
    };
  }, [onBlock?.id, nextBid, rated, myTeamId, purseLeft, maxSafe, going.size, rejected.size]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- pool browser state ----
  const [q, setQ] = useState("");
  const [tagF, setTagF] = useState<string>("");
  const [catF, setCatF] = useState<string>("");
  const [onlyAvail, setOnlyAvail] = useState(true);
  const [limit, setLimit] = useState(40);
  const parsed = useMemo(() => parsePoolQuery(q), [q]);
  function askPool(text: string) {
    setQ(text);
    setTagF("");
    setCatF("");
    setOnlyAvail(true);
    setLimit(40);
    document.getElementById("pool")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const shown = useMemo(() => {
    const t = parsed.name;
    return all
      .filter((p) => (!onlyAvail || !p.team_id) && (!catF || (!p.pend && p.cat === catF)) && (!t || p.full_name.toLowerCase().includes(t)))
      .filter((p) => parsed.filters.every((f) => f.test(p)) && (!parsed.afford || affordable(p)) && (!parsed.wish || wish.has(p.id)))
      .filter((p) =>
        !tagF ? true
        : tagF === "death" ? p.starDeath || p.deathSpec
        : tagF === "pp" ? p.starPP || p.ppSpec
        : tagF === "wk" ? !!p.is_keeper
        : tagF === "clips" ? !!p.clips
        : tagF === "wish" ? wish.has(p.id)
        : p.tag === tagF
      )
      .sort(byIdx("overall_index"));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- affordable follows purse/squad, both in `all`
  }, [all, parsed, tagF, catF, onlyAvail, wish, maxSafe]);

  // USCL: these are the match-day XII limits (0 A+·6 A·6 B, 1 A+·5 A·6 B or 2 A+·3 A·7 B,
  // +1 Legend); the B count is the one that bites — you can't field a side without enough B.
  const aPlus = me.cats["A+"];
  const catRow: [AuctionCategory, string][] =
    props.league === "uscl"
      ? [["A+", "plays ≤2"], ["A", `plays ≤${aPlus >= 2 ? 3 : aPlus === 1 ? 5 : 6}`], ["B", `need ${aPlus >= 2 ? 7 : 6}+`], ["Special", "plays 1"]]
      : [["A", `max ${R.cap.A}`], ["B", "rest of 18"], ["Special", `exactly ${R.cap.Special}`]];

  return (
    <div className="mx-auto w-full max-w-[1280px]">
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">
            War room · <span className="sm:hidden">{props.league === "uscl" ? "USCL Season 2" : "SLL Season 2"}</span>
            <span className="hidden sm:inline">{props.leagueName}</span>
          </p>
          <h1 className="mt-1 flex items-center gap-3 text-3xl sm:text-4xl">
            {myTeam.logo_url && <TeamCrest name={myTeam.name} logoUrl={myTeam.logo_url} size={52} />}
            {myTeam.name}
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted">
          {props.canSwitch && (
            <select className="input !w-auto !py-1.5 text-sm" value={myTeamId} onChange={(e) => setMyTeamId(e.target.value)} aria-label="Team">
              {teams.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          )}
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 animate-pulse rounded-full bg-up" /> live{synced ? ` · ${new Date(synced).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : ""}
          </span>
        </div>
      </div>

      {/* Auction pad removed from the War Room (18 Dec 2026): the hall records sales on its own pad. */}

      {/* tiles */}
      {/* money first (two big tiles), then squad + the four category slots in one compact row */}
      <section className="mt-4 grid gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="grid gap-2">
          <PurseCard left={purseLeft} total={myTeam.purse_total} maxBid={sllMaxBid} places={sllPlaces} legendsNeeded={sllLegendsNeed} topUp={topUpsLeft} />
        </div>
        <div className={`grid gap-2 ${props.league === "uscl" ? "grid-cols-3 sm:grid-cols-6" : "grid-cols-5"}`}>
          <Tile k="Squad" v={`${me.size}`} sub={R.squadMin === R.squadMax ? `of ${R.squadMax}` : `${R.squadMin}–${R.squadMax}`} compact />
          {props.league === "sdll" && <Tile k="Under 35" v={`${me.u35}`} sub={`max ${SLL2_U35_MAX}`} warn={me.u35 >= SLL2_U35_MAX} compact />}
          {props.league === "uscl" && (
            <Tile k="Age 31–34" v={`${me.band}`} sub={`max ${USCL_AGE_BAND.buyMax}`} warn={me.band >= USCL_AGE_BAND.buyMax} compact />
          )}
          {catRow.map(([c, rule]) => (
            <Tile key={c} k={catLabel(c)} v={`${me.cats[c]}`} sub={rule} warn={props.league === "uscl" ? c === "B" && me.cats.B < (me.cats["A+"] >= 2 ? 7 : 6) && R.squadMax - me.size <= (me.cats["A+"] >= 2 ? 7 : 6) - me.cats.B : props.league === "sdll" ? c === "A" && me.cats.A >= R.cap.A : !catRoom(me, c) && c !== "B"} compact />
          ))}
        </div>
      </section>

      {/* On the block: one horizontal band so everything is in view at once (18 Dec 2026 mockup): the player
          (twice as wide), the bid and verdict, his numbers, and who to turn to if we lose him — equal boxes. */}
      <section className="mt-5 rounded-[16px] border border-line bg-surface p-4 shadow-[var(--elev-sm)]">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line pb-2.5">
          <p className="eyebrow !text-red">● On the block</p>
          <p className="text-[0.72rem] leading-snug text-muted">
            <span className="font-semibold text-[#FF7A00]">✦ Player intelligence by CricVideos AI</span> · estimates from top-league and Ball Library records, private to your team
          </p>
        </div>
        <div className="mt-3 grid items-stretch gap-2.5 sm:gap-3 md:grid-cols-2 xl:grid-cols-[2.2fr_1.25fr_1.45fr_1fr]">
          {!onBlock && lot.demo ? (
            // a sample player (demo lot before the real auction, 19 Dec 2026): shown as the big screen shows him; his sale
            // never counts, so no squad, purse or team total changes.
            <div className="flex flex-col items-center gap-3 rounded-[12px] border border-dashed border-[#0b1630] bg-wash px-4 pb-5 pt-4 text-center md:col-span-2 xl:col-span-4">
              <span className="rounded-full bg-[#0b1630] px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-white">Sample player · demo, does not count</span>
              <PlayerPhoto src={lot.demo.photo} name={lot.demo.name} className="h-56 w-44 rounded-[12px]" sizes="180px" />
              <p className="font-display text-3xl leading-tight">{lot.demo.name}</p>
              {lot.demo.cat && <p className="text-sm text-muted">{lot.demo.cat === "L" ? "Legend" : `Cat ${lot.demo.cat}`}</p>}
              <div className="rounded-[12px] bg-[#0b1630] px-6 py-3 text-white">
                {lot.phase === "sold" ? (
                  <p className="font-display text-2xl leading-tight">Sold{lot.leading_team_id ? ` to ${lot.leading_team_id === myTeamId ? "Us" : teams.find((t) => t.id === lot.leading_team_id)?.name ?? ""}` : ""}{lot.current_bid != null ? ` · ${inr(lot.current_bid)}` : ""}</p>
                ) : lot.phase === "unsold" ? (
                  <p className="font-display text-2xl leading-tight">Unsold</p>
                ) : (
                  <>
                    <p className="label-mono !text-white/60">{lot.current_bid != null ? "Current bid" : "Waiting for the first bid"}</p>
                    <p className="font-display text-3xl leading-tight tabular-nums">{lot.current_bid != null ? inr(lot.current_bid) : "—"}</p>
                    {lot.leading_team_id && <p className="text-sm text-white/75">{lot.leading_team_id === myTeamId ? "Us" : teams.find((t) => t.id === lot.leading_team_id)?.name}</p>}
                  </>
                )}
              </div>
              <p className="max-w-sm text-xs text-muted">This is how a real player appears here. Sample players never join a squad or touch a purse.</p>
            </div>
          ) : !onBlock ? (
            // empty block: our crest (USCL's if the team has none) fills the card instead of a blank space
            <div className="flex flex-col items-center gap-3 rounded-[12px] border border-line bg-wash px-4 pb-4 pt-3 text-center md:col-span-2">
              {props.league === "uscl" && (
                <div className="mb-1 flex w-full items-center justify-center gap-5 border-b border-line pb-3">
                  <Image src={usclCrest} alt="USCL — Urban Sports Champions League" className="h-16 w-auto" sizes="60px" />
                  <span className="h-10 w-px bg-line" aria-hidden />
                  <div className="flex flex-col items-center gap-1">
                    <span className="font-mono text-[0.55rem] uppercase tracking-[0.22em] text-muted">Presented by</span>
                    <Image src={playfulBlack} alt="Playful Ventures" className="h-11 w-auto" sizes="90px" />
                  </div>
                </div>
              )}
              {myTeam.logo_url ? (
                <TeamCrest name={myTeam.name} logoUrl={myTeam.logo_url} size={120} />
              ) : (
                <Image src={props.league === "uscl" ? usclCrest : sdllCrest} alt="" className="h-36 w-auto" sizes="120px" />
              )}
              <p className="font-display text-2xl leading-tight">{myTeam.name}</p>
              <p className="max-w-xs text-sm text-muted">Waiting for the next player — he appears here the moment he&apos;s put up.</p>
              <p className="text-xs tabular-nums text-muted">
                Squad {me.size}/{R.squadMax} · Purse left <b className="text-ink">{inr(purseLeft)}</b> · Max bid <b className="text-ink">{inr(maxSafe)}</b>
              </p>
              {/* the rest of the card: a quiet read of where the squad stands */}
              <div className="mt-8 w-full max-w-md border-t border-line pt-6 text-left text-[0.8rem] leading-relaxed text-muted">
                <p className="label-mono mb-2 text-center">Our squad so far · {me.size}</p>
                <ul className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
                  {mine
                    .slice()
                    .sort((a, b) => ["A+", "A", "B", "Special"].indexOf(a.cat) - ["A+", "A", "B", "Special"].indexOf(b.cat))
                    .map((p) => (
                      <li key={p.id} className="flex items-baseline justify-between gap-2">
                        <span className="truncate">{p.full_name}</span>
                        <span className="shrink-0 tabular-nums text-faint">{cl(p)} · {inr(p.sold_price)}</span>
                      </li>
                    ))}
                </ul>
                <p className="mt-3 text-center">
                  {stillNeed > 0 ? <>Need <b className="text-ink">{stillNeed} more</b> to reach {R.squadMin}</> : <>Squad complete</>}{R.squadMax > R.squadMin && <> · room for up to {Math.max(0, R.squadMax - me.size)}</>}
                  {props.league === "uscl" && <> · age 31–34: {me.band}/{USCL_AGE_BAND.buyMax}</>}
                </p>
                {needs.some((n) => n.have < n.target) && (
                  <p className="mt-1 text-center">
                    Still short of: {needs.filter((n) => n.have < n.target).map((n) => n.label.replace(/ \(.*\)/, "").toLowerCase()).join(", ")}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* the player */}
              {/* phones: photo beside the name, then SPI, gaps and buttons across the full width;
                  wider: the photo runs down the left and everything else sits beside it */}
              <div className="min-w-0 rounded-[12px] border border-line bg-wash p-3.5 sm:p-4 md:col-span-2 xl:col-span-1 flex flex-col">
                <div className="mb-3 grid grid-cols-[84px_minmax(0,1fr)] gap-x-3 gap-y-3 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-x-4">
                  <PlayerPhoto src={onBlock.photo_url} name={onBlock.full_name} className="h-[105px] w-[84px] rounded-[10px] sm:row-span-2 sm:h-[150px] sm:w-[120px]" sizes="120px" />
                  <div className="min-w-0 self-center sm:self-start">
                    <h2 className="break-words text-[1.7rem] leading-[0.95] sm:text-[2.6rem]">{onBlock.full_name}</h2>
                    <Chips p={onBlock} />
                    {!!onBlock.roleTags?.length && <div className="mt-2 flex flex-wrap gap-1.5"><RoleTags tags={onBlock.roleTags} size="md" /></div>}
                  </div>
                  <div className="col-span-2 min-w-0 sm:col-span-1 sm:col-start-2">
                    {onBlock.spi && (
                      <div className="flex items-center gap-4 rounded-[10px] border border-line bg-surface px-3 py-2.5">
                        <div className="shrink-0 text-center">
                          <p className="label-mono">SPI</p>
                          <p className="font-display text-3xl font-bold leading-none tabular-nums">{onBlock.spi.score}</p>
                          {onBlock.spi.rank != null && <p className="mt-0.5 text-[0.66rem] text-muted">rank {onBlock.spi.rank}</p>}
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          {([["Batting", onBlock.spi.bat], ["Bowling", onBlock.spi.bowl], ["Fielding", onBlock.spi.fld]] as const).map(([k, v]) => (
                            <div key={k} className="grid grid-cols-[4rem_minmax(0,1fr)_2.25rem] items-center gap-2 text-[0.75rem]">
                              <span className="text-muted">{k}</span>
                              <span className="h-1.5 overflow-hidden rounded-full bg-wash"><span className="block h-full rounded-full bg-ink" style={{ width: `${Math.max(0, Math.min(100, v ?? 0))}%` }} /></span>
                              <b className="text-right font-semibold tabular-nums">{v ?? "—"}</b>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {fills.length > 0 && (
                      <p className="mt-2 text-[0.8rem]"><span className="text-muted">Fills our gaps:</span> <b className="font-semibold text-up">{fills.join(" · ")}</b></p>
                    )}
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <button type="button" onClick={() => toggleWish(onBlock.id)} className={`pill !px-3 !py-1.5 text-[0.8rem] ${wish.has(onBlock.id) ? "!border-[var(--gold-line)] !text-gold" : ""}`}>
                        {wish.has(onBlock.id) ? "★ On your wishlist" : "☆ Add to wishlist"}
                      </button>
                      {onBlock.clips && (
                        <a href={onBlock.clips} target="_blank" rel="noopener noreferrer" className="pill !border-red !px-3 !py-1.5 text-[0.8rem] !text-red">
                          ▶ Ball Library ↗
                        </a>
                      )}
                    </div>
                  </div>
                </div>
                {/* his numbers, folded into the player box: six career numbers, then the three phase economies */}
                <div className="mt-auto border-t border-line pt-3">
                  <StatGrid p={onBlock} tiles />
                </div>
              </div>

              {/* the bid and the verdict */}
              <div className="min-w-0 rounded-[12px] border border-line bg-wash p-3.5 sm:p-4 flex flex-col gap-2">
                {/* The hammer has fallen: the same result the big screen shows, until the next player is put up (19 Dec 2026). */}
                {lotIsThis && lot.phase === "sold" && lot.result ? (
                  <div className="rounded-[10px] bg-[#0b1630] px-3.5 py-3 text-white">
                    <p className="label-mono !text-white/60">Sold to</p>
                    <p className="mt-1 font-display text-2xl leading-tight">{lot.result.team_id === myTeamId ? "Us · " : ""}{lot.result.team ?? "—"}</p>
                    <p className="mt-1 font-display text-4xl leading-none tabular-nums text-[#ff7a70]">{inr(lot.result.price)}</p>
                  </div>
                ) : lotIsThis && lot.phase === "unsold" ? (
                  <div className="rounded-[10px] bg-[#0b1630] px-3.5 py-3 text-white">
                    <p className="label-mono !text-white/60">Result</p>
                    <p className="mt-1 font-display text-3xl leading-none">Unsold</p>
                  </div>
                ) : lotIsThis && (lot.phase === "tender" || lot.phase === "tied") ? (
                  <p className="rounded-[10px] bg-[color-mix(in_srgb,var(--red)_10%,transparent)] px-3 py-1.5 text-sm font-semibold text-red-deep">{lot.phase === "tied" ? "Sealed bids tied: lucky draw" : "Sealed bids open"}</p>
                ) : null}
                <div>
                  <p className="label-mono">{bidIsBase ? "Base" : lotIsThis && ["sold", "unsold"].includes(lot.phase ?? "") ? "Last open bid" : "Current bid"}</p>
                  <p className="mt-1 font-display text-4xl leading-none text-red tabular-nums">{inr(bid)}</p>
                  <p className={`mt-1.5 text-sm font-medium leading-snug ${nextBid <= maxForCat(onBlock.cat) ? "text-up" : "text-red"}`}>
                    {nextBid <= maxForCat(onBlock.cat) ? `We can go to ${inr(maxForCat(onBlock.cat))}${props.league === "sdll" && maxForCat(onBlock.cat) > SLL2_OPEN_CAP ? " (sealed bid past 75,000)" : ""}` : "Beyond our safe limit"}
                  </p>
                </div>
                {!catRoom(me, onBlock.cat, onBlock.age, onBlock.u35) && (
                  <p className="rounded-[10px] bg-[color-mix(in_srgb,var(--red)_8%,transparent)] px-3 py-2 text-sm text-red-deep">
                    {props.league === "uscl"
                      ? me.size >= R.squadMax
                        ? `Our squad is full (${R.squadMax}).`
                        : `Age ${onBlock.age}: we already have ${USCL_AGE_BAND.buyMax} players aged 31–34 — the rulebook allows no more.`
                      : props.league === "sdll"
                        ? me.size >= R.squadMax
                          ? `Our squad is full (${R.squadMax}).`
                          : onBlock.u35 && me.u35 >= SLL2_U35_MAX
                            ? `He is under 35 and we already have ${SLL2_U35_MAX} under 35.`
                            : onBlock.cat === "A" && me.cats.A >= R.cap.A
                              ? `We already have ${R.cap.A} from Category A.`
                              : onBlock.cat === "Special"
                                ? `We already have our ${R.cap.Special} Legends.`
                                : `The places left are needed for our ${R.cap.Special} Legends.`
                        : `We have no ${cl(onBlock)} slot left for him.`}
                  </p>
                )}
                {verdict && <div className="mt-auto [&>*]:mt-0"><DecisionCard p={verdict.p} v={verdict.v} /></div>}
              </div>

            </>
          )}
              {/* what we need next: sits in the band where the numbers used to be (18 Dec 2026) */}
              {/* on a laptop the list scrolls inside the box, so the band keeps the height of the player and bid boxes */}
              <div className={`relative min-w-0 overflow-hidden rounded-[12px] border border-line bg-wash ${onBlock ? "xl:min-h-[22rem]" : "md:col-span-2"}`}>
                <div className={`p-3.5 sm:p-4 ${onBlock ? "xl:absolute xl:inset-0 xl:overflow-y-auto xl:overscroll-contain" : ""}`}>
              <div className="flex items-baseline justify-between gap-2">
                <p className="label-mono">What we need next</p>
                <p className="text-[0.66rem] text-faint">tap a row for options</p>
              </div>
    
              <ul className="mt-1 divide-y divide-line">
                {needs.map((n) => {
                  const done = n.have >= n.target;
                  return (
                    <li key={n.key} className="py-2">
                      <button type="button" onClick={() => askPool(n.q)} className="group -mx-2 flex w-[calc(100%+1rem)] items-center justify-between gap-2 rounded-[10px] px-2 py-1 text-left transition hover:bg-wash">
                        <span className="min-w-0">
                          <span className="font-medium group-hover:text-red-deep">{n.label}</span>
                          <span className="ml-2 text-[0.75rem] tabular-nums text-muted">
                            {n.left} left{n.left ? ` · ${n.canBuy} we can afford` : ""}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="flex gap-0.5" aria-label={`${n.have} of ${n.target}`}>
                            {Array.from({ length: n.target }, (_, i) => (
                              <span key={i} className="h-2 w-2 rounded-full" style={{ background: i < n.have ? (done ? "var(--up)" : "var(--red)") : "var(--line2)" }} />
                            ))}
                          </span>
                          <span className={`tabular-nums text-sm ${done ? "text-up" : "text-red"}`}>{n.have}/{n.target}{done ? " ✓" : ""}</span>
                          <span className="text-muted group-hover:text-red-deep">›</span>
                        </span>
                      </button>
                      {n.picks.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {n.picks.map((p) => (
                            <button key={p.id} type="button" onClick={() => setViewId(p.id)} className="rounded-full border border-line bg-surface px-2.5 py-1 text-[0.78rem] transition hover:border-red" title="Open profile">
                              {wish.has(p.id) && <span className="text-gold">★ </span>}
                              <span className="text-ink">{p.full_name}</span> <span className="tabular-nums text-muted">{cl(p)}{phaseHint(p, n.key)}</span>
                              {p.doubt.length > 0 && <span className="ml-1 text-[#b7791f]" title={`Self-reported, looks doubtful: ${p.doubt.join(", ")}`}>⚠</span>}
                            </button>
                          ))}
                          {n.canBuy > n.picks.length && (
                            <button type="button" onClick={() => askPool(`affordable ${n.q}`)} className="rounded-full px-2.5 py-1 text-[0.78rem] text-red-deep hover:underline">
                              +{n.canBuy - n.picks.length} more →
                            </button>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-[0.66rem] leading-snug text-faint">
                ★ phase stars: top 10 by economy in {PHASES.matches} top-league matches. Suggestions are players still available that fit our category slots and our max safe bid.
              </p>
                </div>
              </div>
          {onBlock && (
            <>
              {/* if we lose him */}
              <div className="min-w-0 rounded-[12px] border border-line bg-wash p-3.5 sm:p-4">
                <p className="label-mono">If we lose him</p>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {alternatives.map((p) => (
                    <li key={p.id}>
                      <button type="button" onClick={() => setViewId(p.id)} className="flex w-full items-center justify-between gap-2 rounded-[8px] bg-surface px-2.5 py-2 text-left hover:ring-1 hover:ring-line" title="Open profile">
                        <span className="min-w-0"><span className="block truncate font-medium">{p.full_name}</span><span className="block truncate text-[0.72rem] text-muted">{cl(p)} · {p.primary_role ?? ""}</span></span>
                        <span className="font-display shrink-0 text-lg tabular-nums">{p.spi ? p.spi.score : num(p.overall_index)}</span>
                      </button>
                    </li>
                  ))}
                  {alternatives.length === 0 && <li className="text-muted">No similar player left that we can afford.</li>}
                </ul>
              </div>
            </>
          )}
        </div>
        {onBlock && props.league === "uscl" && threats.length > 0 && (
              <div className="mt-3 rounded-[10px] border border-line px-3 py-2 text-sm">
                <p>
                  <strong>RTM risk:</strong> if we win him, {threats.filter((x) => x.left >= bid).length} franchise{threats.filter((x) => x.left >= bid).length === 1 ? "" : "s"} can still take him by RTM.{" "}
                  We get one revised bid — a franchise can&apos;t match beyond its purse.
                </p>
                <p className="tabular-nums mt-1 text-[0.78rem] text-muted">
                  {threats.map((x) => `${x.t.name} ${inr(x.left)}`).join(" · ")}
                </p>
              </div>
        )}
      </section>

        {/* Ball Library for the player on the block: right under the block card on
            phones, its own full-width row on laptops (the library goes two-column there) */}
        {onBlock && props.league === "uscl" && (
          <div className="mt-5 [&>div]:mt-0">
            <LibraryPanel key={onBlock.id} name={onBlock.full_name} />
          </div>
        )}

      {/* our squad */}
      <section className="mt-5 rounded-[16px] border border-line bg-surface p-4 shadow-[var(--elev-sm)]">
        <div className="flex items-baseline justify-between">
          <p className="eyebrow">Our squad · {mine.length}{props.league === "sdll" ? ` / ${R.squadMax}` : ""}</p>
          <p className="tabular-nums text-sm text-muted">spent {inr(me.spent)}</p>
        </div>
        <p className="mt-1 text-xs text-muted">Laid out like your Plan: the XII and the bench, with the SLL-2 rules check. Tap a player for his full profile.</p>
        <SquadLayout
          members={mine.map((p) => ({ id: p.id, name: p.full_name, role: p.primary_role, keeper: !!p.is_keeper, price: p.sold_price, acquired: p.acquired, note: cl(p), cat: p.cat, u35: p.u35 }))}
          onOpen={setViewId}
          rules={props.league === "sdll"}
        />
      </section>

      {/* wishlist */}
      <section className="mt-5 rounded-[16px] border border-line bg-surface p-4 shadow-[var(--elev-sm)]">
        <div className="flex items-baseline justify-between gap-2">
          <p className="eyebrow">Our wishlist · {wish.size}</p>
          <p className="text-xs text-muted">Only you see this list</p>
        </div>
        {wish.size === 0 ? (
          <p className="mt-2 text-sm text-muted">Tap ☆ next to any player (pool, profile or on the block) to shortlist him here.</p>
        ) : (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {all
              .filter((p) => wish.has(p.id))
              .sort((a, b) => (a.team_id ? 1 : 0) - (b.team_id ? 1 : 0) || idxOf(b, "overall_index") - idxOf(a, "overall_index"))
              .map((p) => (
                <li key={p.id} className={`flex items-center gap-2 rounded-[10px] border border-line p-2 ${p.team_id ? "opacity-55" : ""} ${p.id === onBlock?.id ? "border-red bg-[color-mix(in_srgb,var(--red)_7%,transparent)]" : ""}`}>
                  {star(p.id)}
                  <button type="button" onClick={() => setViewId(p.id)} className="min-w-0 flex-1 text-left">
                    <p className="truncate font-medium">{p.full_name}</p>
                    <p className="truncate text-[0.72rem] text-muted">
                      {p.team_id
                        ? `Gone · ${p.team_id === myTeamId ? "ours" : teamName(p.team_id)} ${inr(p.sold_price)}`
                        : [cl(p), p.tag, p.id === onBlock?.id ? "ON THE BLOCK" : affordable(p) ? null : "over our limit"].filter(Boolean).join(" · ")}
                    </p>
                  </button>
                  <span className="shrink-0 font-display text-lg">{p.spi ? p.spi.score : num(p.overall_index)}</span>
                </li>
              ))}
          </ul>
        )}
      </section>

      {props.league === "uscl" && (
        <section className="mt-5 rounded-[16px] border border-line bg-surface p-4 shadow-[var(--elev-sm)]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="eyebrow">RTM watch</p>
            <p className={`tabular-nums text-sm ${rtmAgainstUs >= RTM_MAX_AGAINST ? "text-up" : "text-muted"}`}>
              RTMs against us {rtmAgainstUs}/{RTM_MAX_AGAINST}
              {rtmAgainstUs >= RTM_MAX_AGAINST ? " · our buys are now RTM-proof" : ""}
              {iHoldRtm ? " · we hold 1 RTM" : rtm.holders.has(myTeamId) ? " · our RTM is used" : " · we have no RTM"}
            </p>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {[...rtm.holders].map(([id, used]) => (
              <span key={id} className={`whitespace-nowrap rounded-full px-3 py-1 text-[0.8rem] font-medium ${used ? "bg-wash text-muted line-through" : "bg-gold-fill text-gold"}`} title={used ? `Used on ${used.full_name}` : "Still holds its RTM"}>
                {teams.find((t) => t.id === id)?.name}{used ? ` · ${used.full_name}` : " · RTM"}
              </span>
            ))}
          </div>
          {lostToRtm.length > 0 && (
            <p className="mt-2 text-sm text-red-deep">Lost to RTM: {lostToRtm.map((p) => `${p.full_name} (${teams.find((t) => t.id === p.team_id)?.name}, ${inr(p.sold_price)})`).join(" · ")}</p>
          )}
        </section>
      )}

      {/* pool */}
      <section id="pool" className="scroll-mt-4 mt-5 rounded-[16px] border border-line bg-surface p-4 shadow-[var(--elev-sm)]">
        <div className="flex flex-wrap items-center gap-2">
          <p className="eyebrow mr-2">Pool</p>
          <div className="relative w-full sm:w-[26rem]">
            <input
              className="input !py-2 !pr-8 text-sm"
              placeholder="Ask the pool, e.g. left arm spinners"
              value={q}
              onChange={(e) => { setQ(e.target.value); setLimit(40); }}
            />
            {q && (
              <button type="button" aria-label="Clear" onClick={() => setQ("")} className="absolute right-2 top-1/2 -translate-y-1/2 px-1 text-muted hover:text-ink">✕</button>
            )}
          </div>
          <label className="flex items-center gap-1.5 text-xs text-muted">
            <input type="checkbox" checked={onlyAvail} onChange={(e) => setOnlyAvail(e.target.checked)} className="accent-[var(--red-deep)]" /> available only
          </label>
          <span className="tabular-nums ml-auto text-xs text-muted">{shown.length} players</span>
        </div>
        {q.trim() ? (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[0.78rem]">
            <span className="text-muted">Showing</span>
            {parsed.filters.map((f) => (
              <span key={f.label} className="rounded-full bg-[color-mix(in_srgb,var(--red)_10%,transparent)] px-2.5 py-0.5 font-medium text-red-deep">{f.label}</span>
            ))}
            {parsed.afford && <span className="rounded-full bg-[color-mix(in_srgb,var(--up)_12%,transparent)] px-2.5 py-0.5 font-medium text-up">we can afford</span>}
            {parsed.wish && <span className="rounded-full px-2.5 py-0.5 font-medium text-gold" style={{ background: "var(--gold-fill)" }}>★ wishlist</span>}
            {parsed.name && <span className="rounded-full bg-wash px-2.5 py-0.5">name “{parsed.name}”</span>}
            {!parsed.filters.length && !parsed.name && !parsed.afford && !parsed.wish && <span className="text-muted">everyone</span>}
            <span className="text-muted">{onlyAvail ? "· still available" : "· incl. sold"}</span>
          </div>
        ) : (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[0.78rem]">
            <span className="text-muted">Try</span>
            {SEARCH_EXAMPLES.map((x) => (
              <button key={x} type="button" onClick={() => { setQ(x); setLimit(40); }} className="rounded-full border border-dashed border-line2 px-2.5 py-0.5 text-muted hover:border-red hover:text-red-deep">{x}</button>
            ))}
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[["", "All"], ["death", "★ Death"], ["pp", "★ Powerplay"], ...BOWL_TAGS.map((t) => [t, t]), ["wk", "Keepers"], ["clips", "▶ Has clips"], ["wish", `★ Wishlist (${wish.size})`]].map(([k, l]) => (
            <button key={k} type="button" className="pill !px-3 !py-1.5" data-active={tagF === k} onClick={() => { setTagF(k); setLimit(40); }}>
              {l}
            </button>
          ))}
          <span className="mx-1 w-px bg-line" />
          {(props.league === "uscl" ? (["", "A+", "A", "B", "Special"] as const) : (["", "A", "B", "Special"] as const)).map((c) => (
            <button key={c} type="button" className="pill !px-3 !py-1.5" data-active={catF === c} onClick={() => { setCatF(c); setLimit(40); }}>
              {c ? catLabel(c) : "Any category"}
            </button>
          ))}
        </div>
        {/* phones: one card per player — the full table is too wide to read */}
        <ul className="mt-3 divide-y divide-line sm:hidden">
          {shown.slice(0, limit).map((p) => (
            <li key={p.id} className={`flex items-center gap-2 ${p.id === lot.player_id ? "bg-[color-mix(in_srgb,var(--red)_7%,transparent)]" : ""} ${p.team_id ? "opacity-50" : ""}`}>
              {star(p.id, "px-1 py-2")}
              <button type="button" onClick={() => setViewId(p.id)} className="flex min-w-0 flex-1 items-center gap-3 py-2.5 text-left">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {p.full_name}
                    {p.starDeath && <span className="ml-1 text-gold">★D</span>}
                    {p.starPP && <span className="ml-1 text-gold">★P</span>}
                    {p.doubt.length > 0 && <span className="ml-1 text-[#b7791f]" title={`Self-reported, looks doubtful: ${p.doubt.join(", ")}`}>⚠</span>}
                  </p>
                  <p className="truncate text-[0.75rem] text-muted">
                    {[cl(p), p.tag, p.is_keeper ? "WK" : null, p.team_id ? `${teams.find((t) => t.id === p.team_id)?.name} ${inr(p.sold_price)}` : null].filter(Boolean).join(" · ")}
                  </p>
                  <p className="mt-0.5 text-[0.75rem] tabular-nums text-ink">
                    SR <b>{num(p.bat_sr)}</b> · Avg <b>{num(p.bat_avg)}</b> · Econ <b>{num(p.economy)}</b>
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-display text-xl leading-none">{p.spi ? p.spi.score : num(p.overall_index)}</p>
                  <p className="label-mono mt-1">{props.league === "sdll" ? "SPI" : "Index"}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-3 hidden overflow-x-auto sm:block">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="text-left">
                {["Player", "Cat", "Bowling", "Mat", "Runs", "Avg", "SR", "Wkts", "Econ", props.league === "sdll" ? "SPI" : "Index", ""].map((h) => (
                  <th key={h} className="label-mono border-b border-line px-2 py-2">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.slice(0, limit).map((p) => (
                <tr key={p.id} className={`border-b border-line ${p.id === lot.player_id ? "bg-[color-mix(in_srgb,var(--red)_7%,transparent)]" : ""} ${p.team_id ? "opacity-50" : ""}`}>
                  <td className="px-2 py-1.5">
                    {star(p.id, "mr-1.5 align-middle !text-base")}
                    <button type="button" onClick={() => setViewId(p.id)} className="text-left font-medium underline-offset-4 hover:text-red hover:underline">{p.full_name}</button>
                    {p.starDeath && <span className="ml-1 text-gold" title="Top 10 death bowler">★D</span>}
                    {p.starPP && <span className="ml-1 text-gold" title="Top 10 powerplay bowler">★P</span>}
                    {p.doubt.length > 0 && <span className="ml-1 text-[#b7791f]" title={`Self-reported, looks doubtful: ${p.doubt.join(", ")}`}>⚠</span>}
                    {p.team_id && <span className="ml-1 text-[0.7rem] text-muted">· {teams.find((t) => t.id === p.team_id)?.name} {inr(p.sold_price)}</span>}
                  </td>
                  <td className="px-2">{cl(p)}</td>
                  <td className="px-2 text-muted">{p.tag ?? "—"}{p.is_keeper ? " · WK" : ""}</td>
                  <td className="tabular-nums px-2">{num(p.bat_matches)}</td>
                  <td className="tabular-nums px-2">{num(p.runs)}</td>
                  <td className="tabular-nums px-2">{num(p.bat_avg)}</td>
                  <td className="tabular-nums px-2">{num(p.bat_sr)}</td>
                  <td className="tabular-nums px-2">{num(p.wickets)}</td>
                  <td className="tabular-nums px-2">{num(p.economy)}</td>
                  <td className="tabular-nums px-2 font-medium">{p.spi ? p.spi.score : num(p.overall_index)}</td>
                  <td className="px-2">{p.clips && <a href={p.clips} target="_blank" rel="noopener noreferrer" className="text-red" title="Watch clips">▶</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {shown.length > limit && (
          <button type="button" className="btn-ghost mt-3" onClick={() => setLimit((l) => l + 60)}>
            Show more ({shown.length - limit})
          </button>
        )}
      </section>
      {viewId && byId.get(viewId) && (
        <ProfileSheet
          p={byId.get(viewId)!}
          teamName={teamName(byId.get(viewId)!.team_id)}
          ours={byId.get(viewId)!.team_id === myTeamId}
          onClose={() => setViewId(null)}
          star={star(viewId)}
        />
      )}
    </div>
  );
}

// A player's full War Room profile without putting him on the block — for our
// own squad, and any name in the pool table.
export function ProfileSheet({ p, teamName, ours, onClose, star, extra }: { p: Enriched; teamName: string; ours: boolean; onClose: () => void; star: React.ReactNode; extra?: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const how = p.acquired === "owner" ? "Owner pick" : p.acquired === "retained" ? "Retained" : p.acquired === "rtm" ? "Won by RTM" : p.acquired === "auction" ? "Bought at auction" : null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={p.full_name}>
      {/* wide on laptops when he's on film, so the library inside can go two-column */}
      <div className={`max-h-[92vh] w-full overflow-y-auto rounded-t-[18px] bg-surface p-4 shadow-2xl sm:rounded-[18px] sm:p-5 ${p.clips ? "max-w-[1040px]" : "max-w-[640px]"}`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <p className="eyebrow">{ours ? "Our squad" : p.team_id ? teamName : "In the pool"}</p>
          <button type="button" onClick={onClose} className="-mr-1 -mt-1 rounded-full px-3 py-1 text-xl leading-none text-muted hover:bg-wash hover:text-ink" aria-label="Close">×</button>
        </div>
        <div className="mt-2 flex gap-4">
          <PlayerPhoto src={p.photo_url} name={p.full_name} className="h-24 w-20 shrink-0 rounded-[10px] sm:h-28 sm:w-24" sizes="96px" />
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-2 text-2xl leading-tight sm:text-3xl">{p.full_name} {star}</h2>
            <Chips p={p} />
            {p.team_id && (
              <p className="mt-2 text-sm text-muted">
                {[how, inr(p.sold_price)].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
        </div>
        <StatGrid p={p} />
        {extra}
        {LEAGUE === "uscl" && <LibraryPanel key={p.id} name={p.full_name} defaultOpen />}
      </div>
    </div>
  );
}

const num = (v: number | null | undefined) => (v == null ? "—" : String(Math.round(v * 10) / 10));
const phaseHint = (p: Enriched, key: string) =>
  key === "death" && p.phase?.death.econ != null ? ` · ${p.phase.death.econ}` : key === "pp" && p.phase?.pp.econ != null ? ` · ${p.phase.pp.econ}` : "";

// Our purse and the most we can bid now, in one card (18 Dec 2026).
function PurseCard({ left, total, maxBid, places, legendsNeeded, topUp }: { left: number; total: number; maxBid: number; places: number; legendsNeeded: number; topUp: number }) {
  const n = (v: number) => Math.round(v).toLocaleString("en-IN");
  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-[12px] border border-[#0b1630] bg-[#0b1630] text-white">
      <div className="px-3.5 py-3 sm:px-4">
        <p className="label-mono !text-white/60">Current purse</p>
        <p className="mt-2 font-display text-[1.9rem] leading-none tabular-nums sm:text-[2.3rem]"><span className="text-[0.6em] text-white/60">$</span>{n(left)}</p>
        <p className="mt-2 text-[0.72rem] leading-snug text-white/65">of ${n(total)}{topUp ? ` · +$${n(topUp)} top-up open` : ""}</p>
      </div>
      <div className="border-l border-white/15 px-3.5 py-3 sm:px-4">
        <p className="label-mono !text-white/60">Max bid</p>
        <p className="mt-2 font-display text-[1.9rem] leading-none tabular-nums text-[#ff7a70] sm:text-[2.3rem]"><span className="text-[0.6em] text-white/60">$</span>{n(maxBid)}</p>
        <p className="mt-2 text-[0.72rem] leading-snug text-white/65">{places ? `keeps ${places - 1} place${places - 1 === 1 ? "" : "s"}${legendsNeeded ? ` (${legendsNeeded} Legend${legendsNeeded === 1 ? "" : "s"})` : ""} at base · open bids to $75,000, sealed to $1,50,000` : "squad full"}</p>
      </div>
    </div>
  );
}

export function Tile({ k, v, sub, strong, warn, compact }: { k: string; v: string; sub?: string; strong?: boolean; warn?: boolean; compact?: boolean }) {
  const frame = warn ? "border-red/50 bg-[color-mix(in_srgb,var(--red)_6%,transparent)]" : "border-line bg-surface";
  if (compact)
    return (
      <div className={`flex flex-col items-center justify-center rounded-[12px] border px-1 py-2.5 text-center ${frame}`}>
        <p className="label-mono !tracking-[0.08em]">{k}</p>
        <p className="mt-1 font-display text-2xl leading-none">{v}</p>
        {sub && <p className="mt-1.5 text-[0.65rem] leading-tight text-muted">{sub}</p>}
      </div>
    );
  return (
    <div className={`flex flex-col rounded-[12px] border px-3.5 py-3 sm:px-4 ${frame}`}>
      <p className="label-mono">{k}</p>
      <p className={`mt-2 font-display leading-none tabular-nums ${strong ? "text-[1.7rem] text-red sm:text-3xl" : "text-xl"}`}>{v}</p>
      {sub && <p className="mt-2 text-[0.72rem] leading-snug text-muted">{sub}</p>}
    </div>
  );
}

function Chips({ p }: { p: Enriched }) {
  const chips = [cl(p), p.primary_role, p.tag, p.is_keeper && !/keep/i.test(p.primary_role ?? "") ? "Keeper" : null, p.lhb ? "Left-hand bat" : null].filter(Boolean);
  // brand sans, not the mono badge face, so the chips sit with the rest of the card
  const chip = "whitespace-nowrap rounded-full px-3 py-1 text-[0.8rem] font-medium";
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      {p.age && (
        <span className={`${chip} bg-[var(--red)] font-semibold text-white`}>Age {p.age}{inAgeBand(p.age) ? " · 31–34 band" : ""}</span>
      )}
      {chips.map((c) => (
        <span key={c as string} className={`${chip} bg-wash text-ink`}>{c}</span>
      ))}
      <RoleTags tags={p.roleTags} size="md" />
      {p.starDeath && <span className={`${chip} bg-gold-fill text-gold`}>★ Top-10 death economy</span>}
      {p.starPP && <span className={`${chip} bg-gold-fill text-gold`}>★ Top-10 powerplay economy</span>}
      {p.doubt.length > 0 && (
        <span className={`${chip} whitespace-normal`} style={{ background: "#fff4e0", color: "#9a5b00" }} title="Self-reported on the USCL registration — check CricHeroes before trusting the stats or the Index">
          ⚠ Self-reported stats: {p.doubt.join(", ")}
        </span>
      )}
    </div>
  );
}

// Good / middling / poor for a 30+ T20 league — the colour is the read at a glance.
type Tone = "good" | "ok" | "poor";
const toneCls: Record<Tone, string> = { good: "text-up", ok: "text-[#b7791f]", poor: "text-red" };
const hi = (v: number | null | undefined, good: number, ok: number): Tone | null => (v == null ? null : v >= good ? "good" : v >= ok ? "ok" : "poor");
const lo = (v: number | null | undefined, good: number, ok: number): Tone | null => (v == null ? null : v <= good ? "good" : v <= ok ? "ok" : "poor");

function StatGrid({ p, tiles }: { p: Enriched; tiles?: boolean }) {
  const ph = p.phase;
  const cells: { k: string; v: string; tone?: Tone | null; key?: boolean }[] = [
    { k: "Mat", v: num(p.bat_matches) },
    { k: "Runs", v: num(p.runs) },
    { k: "Avg", v: num(p.bat_avg), tone: hi(p.bat_avg, 30, 20), key: true },
    { k: "SR", v: num(p.bat_sr), tone: hi(p.bat_sr, 150, 125), key: true },
    { k: "Wkts", v: num(p.wickets) },
    { k: "Econ", v: num(p.economy), tone: lo(p.economy, 7, 8.5), key: true },
  ];
  const phases = ph
    ? ([
        ["PP econ", ph.pp, 7.5, 9],
        ["Middle econ", ph.mid, 7, 8.5],
        ["Death econ", ph.death, 9, 11],
      ] as const)
        .filter(([, s]) => s.balls > 0)
        .map(([k, s, g, o]) => ({ k, v: String(s.econ ?? "—"), sub: `${s.wkts}w · ${s.balls}b`, tone: lo(s.econ, g, o) }))
    : [];
  // On the block (18 Dec 2026): nine equal tiles, 3 × 3 — the six career numbers, then the three phase economies.
  if (tiles) {
    const ph3 = (["PP", "Mid", "Death"] as const).map((k, i) => {
      const x = ph ? [ph.pp, ph.mid, ph.death][i] : null;
      const has = !!x && x.balls > 0;
      return { k: `${k} econ`, v: has ? String(x!.econ ?? "—") : "—", sub: has ? `${x!.wkts}w · ${x!.balls}b` : "no data", tone: has ? lo(x!.econ, [7.5, 7, 9][i], [9, 8.5, 11][i]) : null };
    });
    return (
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {[...cells.map((c) => ({ ...c, sub: "" })), ...ph3].map((c, i) => (
          <div key={c.k} className={`flex flex-col justify-center rounded-[8px] border border-line bg-surface px-1.5 py-1.5 text-center ${i >= 6 ? "sm:col-span-2" : ""}`}>
            <p className="label-mono !text-[0.6rem]">{c.k}</p>
            <p className={`font-display text-xl font-bold leading-tight tabular-nums ${c.tone ? toneCls[c.tone] : "text-ink"}`}>{c.v}</p>
            {c.sub && <p className="text-[0.62rem] tabular-nums text-muted">{c.sub}</p>}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="mt-4 space-y-2">
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {cells.map((c) => (
          <div key={c.k} className={`rounded-[10px] px-2 py-1.5 text-center ${c.key ? "bg-wash" : ""}`}>
            <p className="label-mono">{c.k}</p>
            <p className={`font-display leading-tight tabular-nums ${c.key ? "text-2xl font-bold" : "text-xl"} ${c.tone ? toneCls[c.tone] : "text-ink"}`}>{c.v}</p>
          </div>
        ))}
      </div>
      {phases.length > 0 && (
        <div className="grid grid-cols-3 gap-1.5">
          {phases.map((c) => (
            <div key={c.k} className="rounded-[10px] border border-line px-2 py-1.5 text-center">
              <p className="label-mono">{c.k}</p>
              <p className={`font-display text-xl font-bold leading-tight tabular-nums ${c.tone ? toneCls[c.tone] : "text-ink"}`}>{c.v}</p>
              <p className="text-[0.68rem] text-muted tabular-nums">{c.sub}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
