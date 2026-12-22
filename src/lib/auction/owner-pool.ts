import "server-only";
import { hallPhotos } from "@/lib/hall-photos";
import { createHash } from "node:crypto";
import { privateFile } from "@/lib/owners-private";
import { loadRoleTags, type RoleTag } from "@/lib/auction/role-tags";
import { createAdminClient } from "@/lib/supabase/admin";
import { byRec, POOL_LOCKED } from "@/lib/auction/recommend-rules";
import sll2Pool from "@/lib/auction/sll2-pool.json";

// The live player pool for the owners' portal: every Season 2 registration as
// it comes in, grouped Selected / Under review / Rejected from the league's
// vetting. Owners see cricket and work details only — never phone, email, date
// of birth, Aadhaar, fee or vetting notes.
// The same four stages as the league admin (playful-site src/app/admin/stage.ts, 20 Nov 2026 — change both
// together), so owners watch every registration move: new → one check done → in the pool. Two checks: the
// fee (accounts) and corporate profiling (LinkedIn 500+ / under 500 vetted; or a franchise owner's
// recommendation required; or rejected). Owners see the stage only, never the fee amount or UPI reference.
// "unpaid" (25 Nov 2026, Nikhil): page 1 of the form saved, fee not paid yet. Owners now see them too,
// clearly tagged "Payment pending", so they know the player is not in the pool yet.
export type PoolStatus = "unpaid" | "new" | "fee_pending" | "profiling_pending" | "pool" | "rejected";
// SLL-2 Rules, Article 2 (SPI): age = completed years on Sat 31 Jul 2027 (cut-off moved from 7 Mar 2027, Nikhil 8 Dec 2026).
export type AgeBand = "Under 35" | "35–39" | "40+";
// Category from the rules. Legend (rule 2.17): (b) aged 55+ on 31 July 2027 (since 8 Dec the same date as AGE_CUTOFF),
// worked out here from the date of birth; or (a) named by the League. The (a) list was locked on 9 Dec 2026 (Nikhil):
// batting average under 15.5 and Legend bowling score under 60, players in the pool only, plus committee decisions.
// It lives in owners-private/legends.json (player_master ids), read below, so it can change without a deploy.
// Everyone else, in every age bracket (Under 35 included since 9 Dec 2026: no category above A), splits A / B by
// SPI rank within the bracket, published after registration closes — until then "A/B" (SPI pending).
// A and B are out (17 Dec 2026): the official auction list's categories, owners-private/categories.json { cats: { <key>: "A" | "B" | "L" } },
// keyed like playful-site src/lib/spi-key.ts. A player missing from that file still reads "A/B" (pending).
export type Category = "Legend" | "A" | "B" | "A/B";
const spiKey = (id: string, masterId: string | null) => createHash("sha256").update(`sll2:${masterId ?? `r:${id}`}`).digest("hex").slice(0, 12);
export const AGE_CUTOFF = "2027-07-31";
export const LEGEND_AGE_CUTOFF = "2027-07-31";
// League decisions on one player's age bracket, whatever his date of birth gives (keyed by player_master id).
// Dr. Shobhit Sharma plays in the 40+ bracket (Nikhil, 8-9 Dec 2026). The same map is in playful-site src/lib/age.ts.
// League exception (Nikhil, 22 Dec 2026): a team may hold at most 6 players aged 35–39; where a squad had more, its
// oldest 35–39 players play as 40+. Bhiwadi: Rahul Kumar, Arvind Kumar · Delhi Giants: Sachin Kumar, Sunir Bhalla ·
// Goa Monks: Somya Vardhan Azad · Gurugram: Sathya Ram · Tokyo: Karamvir Singh Lall. They show "40+ · Exception".
export const AGE_EXCEPTION = new Set([
  "997f09fd-5962-4057-ae94-331bb9ae3433", "95e18401-3f93-4604-94a4-8823df616c70", "6c7b27b1-2394-4c23-891a-3cb5df2f3d7c",
  "d67490b4-864d-4b9b-abf6-322fe9f5d21e", "065f8686-8ed6-4a25-9731-1da586957d50", "ec8947b4-231f-4234-aaab-2048f402eea1",
  "1b331036-f6c7-4b20-8d6c-9160b0578fbb",
]);
export const AGE_BAND_OVERRIDE: Record<string, AgeBand> = {
  "945561f0-27f2-45c1-bb41-ad30df36254c": "40+",
  ...Object.fromEntries([...AGE_EXCEPTION].map((id) => [id, "40+" as AgeBand])),
};
export const LEGEND_MIN_AGE = 55;
export const RETAIN_MIN_AGE = 35; // minimum age on AGE_CUTOFF for a retained player
export type PoolEntry = {
  id: string;
  name: string;
  status: PoolStatus;
  recommend: boolean; // corporate profiling asked for a franchise owner's recommendation
  // How many owners recommended this player (owner_recommendations). Owners see the count only — which
  // teams did would show their auction interest; the team names stay on the league admin.
  recBy: string[];
  mine: boolean; // the signed-in owner's own team is one of them
  viaRec: boolean; // in the pool because of a recommendation (withdrawing it takes him back out)
  returning: boolean;
  role: string;
  employer: string | null;
  designation: string | null;
  photo: string | null;
  lastTeam: string | null; // Season 1 team, for returning players
  hasData: boolean; // match stats on record
  // CricHeroes career headline (player_master.stats). Cricket numbers only.
  stats: { m: number | null; runs: number | null; avg: number | null; sr: number | null; hs: string | null; wk: number | null; econ: number | null; best: string | null; ct: number | null; stp: number | null } | null;
  // The full CricHeroes career (Plan tab analytics, 3 Dec 2026): every number from the four stat tabs. Cricket only.
  cs: Record<string, number | string> | null;
  checkedOn: string | null; // ISO date the league team last entered them from CricHeroes
  at: string; // registered
  feePaid: boolean; // the league's accounts team verified the registration fee (never the amount or UTR)
  ageBand: AgeBand | null; // SPI age bracket only; owners never see the date of birth
  cat: Category | null; // null = no date of birth on file yet
  owner: string | null; // franchise this player owns (owner marker on the league admin)
  retained: string | null; // franchise that retained him before the auction (owners-private/retentions.json)
  keeper: boolean;
  roleTags: RoleTag[]; // top-10 jobs in the top leagues, e.g. Death bowler #2 (role-tags.ts)
  tags: string[]; // CricHeroes player-type tags, e.g. Hard Hitter · Economist
  chLink: string | null; // public CricHeroes profile (https://cricheroes.com/… only)
  sold?: { team: string; price: number } | null; // bought in the hall tonight (laid on in the browser, LivePool usePool)
};

const SEASON = "SDLL-S2";
function stageOf(r: { status: string; fee_status: string | null; linkedin_verified: boolean | null }): PoolStatus {
  if (r.status === "awaiting_payment") return "unpaid";
  if (r.status === "rejected") return "rejected";
  if (r.status === "approved") return "pool";
  const fee = r.fee_status === "verified";
  const prof = r.linkedin_verified != null && r.status !== "under_review";
  if (prof && !fee) return "fee_pending";
  if (fee) return "profiling_pending";
  return "new";
}

type Master = {
  id: string;
  primary_role: string | null;
  batting_style: string | null;
  bowling_style: string | null;
  last_team: string | null;
  stats: unknown;
  dob: string | null;
  cricheroes_link: string | null;
};

// The form's own answers first; a returning player's record fills the gaps.
function roleOf(
  r: {
    batting_hand: string | null;
    bowling_type: string | null;
    allrounder: string | null;
    is_keeper: boolean | null;
  },
  m?: Master,
) {
  if (
    !r.batting_hand &&
    !r.bowling_type &&
    !r.allrounder &&
    !r.is_keeper &&
    m?.primary_role
  )
    return [m.primary_role, m.bowling_style].filter(Boolean).join(" · ");
  const bits = [
    r.is_keeper ? "Wicket-keeper" : null,
    r.allrounder,
    r.batting_hand?.replace(" Batsman", " bat"),
    r.bowling_type,
  ].filter(Boolean);
  return bits.join(" · ") || "Role not given";
}

// Once the pool is locked (Nikhil, 17 Dec 2026) owners get the FINAL pool only: approved players, plus owners and
// retained players, who are with their teams. Everyone who didn't make it (unpaid, new, held) stays on the server.
// Withdrawn from the auction after the pool was locked (sll2-pool.json withdrawn: Pulkit Bhardwaj, 19 Dec 2026).
const WITHDRAWN = new Set(Object.entries((sll2Pool as { players: Record<string, { withdrawn?: boolean }> }).players).filter(([, v]) => v.withdrawn).map(([k]) => k));
const inFinalPool = (p: PoolEntry) => !WITHDRAWN.has(p.id) && (!POOL_LOCKED || p.status === "pool" || !!p.owner || !!p.retained);

export async function loadOwnerPool({
  photos = true,
  teamId = null,
}: { photos?: boolean; teamId?: string | null } = {}): Promise<PoolEntry[] | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = createAdminClient() as any;
  const { data, error } = await sb
    .from("registrations")
    .select(
      "id, phone, full_name, status, fee_status, linkedin_verified, is_returning, master_id, batting_hand, bowling_type, allrounder, is_keeper, employer, designation, photo_thumb_path, created_at, dob, owner_team, cricheroes_link, admin_note",
    )
    .eq("season", SEASON)
    .order("created_at", { ascending: false });
  if (error) return null;

  type Row = {
    id: string;
    phone: string | null;
    full_name: string;
    status: string;
    fee_status: string | null;
    linkedin_verified: boolean | null;
    is_returning: boolean;
    master_id: string | null;
    batting_hand: string | null;
    bowling_type: string | null;
    allrounder: string | null;
    is_keeper: boolean | null;
    employer: string | null;
    designation: string | null;
    photo_thumb_path: string | null;
    created_at: string;
    dob: string | null;
    owner_team: string | null;
    cricheroes_link: string | null;
    admin_note: string | null; // read only for the "Pool by recommendation" tag; never sent to owners
  };
  // Nobody is hidden by phone number (Nikhil, 7 Nov): test entries are deleted, not filtered.
  const rows = (data ?? []) as Row[];

  // Players who reached the payment step of the form and stopped there (Nikhil, 25 Nov 2026): no
  // registration row yet, only their start (registration_starts, step "payment"). Shown as Payment pending.
  type Start = { id: string; phone: string; full_name: string; master_id: string | null; is_returning: boolean; created_at: string; last_active_at: string | null };
  const haveRegPhone = new Set(rows.map((r) => (r.phone ?? "").replace(/\D/g, "").slice(-10)));
  const starts = ((
    await sb
      .from("registration_starts")
      .select("id, phone, full_name, master_id, is_returning, created_at, last_active_at")
      .eq("season", SEASON)
      .eq("step", "payment")
      .is("registration_id", null)
  ).data ?? []) as Start[];
  const stalled = starts.filter((x) => !haveRegPhone.has((x.phone ?? "").replace(/\D/g, "").slice(-10)));

  const ids = [...rows.map((r) => r.master_id), ...stalled.map((x) => x.master_id)].filter(Boolean) as string[];

  // Retentions and owners who have not finished registering (Nikhil, 7 Dec 2026): one private JSON, keyed by
  // player_master id, so a mark also holds for someone still at the payment step and switches on by itself the
  // day an unregistered player registers. Shape: { "<team>": { owners: [masterId], retained: [masterId] } }.
  const ownerByMaster = new Map<string, string>();
  const retainedByMaster = new Map<string, string>();
  try {
    const f = await privateFile(sb, "retentions.json");
    if (f) {
      const j = JSON.parse(await f.text()) as Record<string, { owners?: string[]; retained?: string[] }>;
      for (const [t, v] of Object.entries(j)) {
        for (const id of v.owners ?? []) ownerByMaster.set(id, t);
        for (const id of v.retained ?? []) retainedByMaster.set(id, t);
      }
    }
  } catch {}
  // Legends named under rule 2.17(a) (locked 9 Dec 2026): owners-private/legends.json, keyed by player_master id like
  // retentions.json, so the mark also switches on by itself the day a named player registers. Shape: { legends: [{ id, name }] }.
  const legendByMaster = new Set<string>();
  try {
    const f = await privateFile(sb, "legends.json");
    if (f) for (const l of (JSON.parse(await f.text()) as { legends?: { id: string }[] }).legends ?? []) legendByMaster.add(l.id);
  } catch {}
  let official: Record<string, string> = {};
  try {
    const f = await privateFile(sb, "categories.json");
    if (f) official = (JSON.parse(await f.text()) as { cats?: Record<string, string> }).cats ?? {};
  } catch {}
  const roleTags = await loadRoleTags(sb);
  const masters = new Map<string, Master>();
  if (ids.length) {
    const { data: ms } = await sb
      .from("player_master")
      .select(
        "id, primary_role, batting_style, bowling_style, last_team, stats, dob, cricheroes_link",
      )
      .in("id", ids);
    for (const m of (ms ?? []) as Master[]) masters.set(m.id, m);
  }
  // Owners' recommendations (playful-site supabase/registration_v8.sql); none until that table exists.
  const recs = new Map<string, { team_id: string; team_name: string }[]>();
  {
    const { data: rs } = await sb.from("owner_recommendations").select("registration_id, team_id, team_name");
    for (const x of (rs ?? []) as { registration_id: string; team_id: string; team_name: string }[])
      recs.set(x.registration_id, [...(recs.get(x.registration_id) ?? []), x]);
  }
  const statsOn = (m?: Master) =>
    !!m?.stats &&
    typeof m.stats === "object" &&
    Object.keys(m.stats as object).length > 0;

  // Photos sit in a private bucket: hand out short-lived links to the thumbnails only.
  const signed = new Map<string, string>();
  const paths = photos
    ? (rows.map((r) => r.photo_thumb_path).filter(Boolean) as string[])
    : [];
  if (paths.length) {
    const { data: urls } = await sb.storage
      .from("registrations")
      .createSignedUrls(paths, 60 * 60);
    for (const u of (urls ?? []) as {
      path: string | null;
      signedUrl: string | null;
    }[])
      if (u.path && u.signedUrl) signed.set(u.path, u.signedUrl);
  }

  // The big screen's own photo first (19 Dec 2026), so the pool shows the same picture as the room.
  const hallPics = photos ? await hallPhotos(sb, rows.map((r) => r.id)) : new Map<string, string>();

  const num = (v: unknown) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
  const headline = (m?: Master): PoolEntry["stats"] => {
    if (!statsOn(m)) return null;
    const st = m!.stats as Record<string, unknown>;
    return {
      m: num(st.matches),
      runs: num(st.runs),
      avg: num(st.bat_avg),
      sr: num(st.bat_sr),
      hs: st.highest != null ? String(st.highest) : null,
      wk: num(st.wickets),
      econ: num(st.economy),
      best: st.best_bowling != null ? String(st.best_bowling) : null,
      ct: num(st.caught_behind),
      stp: num(st.stumpings),
    };
  };
  const CS_KEYS = ["matches","innings","not_outs","runs","highest","bat_avg","bat_sr","thirties","fifties","hundreds","fours","sixes","ducks","bat_won","bat_lost",
    "bowl_innings","overs","maidens","wickets","bowl_runs","best_bowling","three_w","five_w","economy","bowl_sr","bowl_avg","wides","noballs","dot_balls","bowl_fours","bowl_sixes",
    "catches","caught_behind","run_outs","stumpings","assisted_run_outs","captain_matches","captain_toss_won","captain_win_pct","captain_loss_pct"];
  const career = (m?: Master): PoolEntry["cs"] => {
    if (!statsOn(m)) return null;
    const st = m!.stats as Record<string, unknown>, o: Record<string, number | string> = {};
    for (const k of CS_KEYS) { const v = st[k]; if (v == null || v === "") continue; const n = Number(v); o[k] = Number.isFinite(n) && !/[*/]/.test(String(v)) ? n : String(v); }
    return o;
  };
  // Only the league team's own CricHeroes entry earns the "checked" mark (same rule as the admin red tick).
  const checked = (m?: Master) => {
    const st = (m?.stats ?? {}) as Record<string, unknown>;
    return typeof st._by === "string" && /cricheroes/i.test(st._by) && typeof st._updated === "string" ? st._updated : null;
  };

  const ageOn = (dob: string | null, cutoff = AGE_CUTOFF) => {
    if (!dob) return null;
    const b = new Date(dob), c = new Date(cutoff);
    if (Number.isNaN(b.getTime())) return null;
    return c.getFullYear() - b.getFullYear() - (c.getMonth() < b.getMonth() || (c.getMonth() === b.getMonth() && c.getDate() < b.getDate()) ? 1 : 0);
  };
  // Retention check (Nikhil, 7 Dec 2026): no one under 35 on the cut-off date can be retained. A player marked in
  // retentions.json who is under 35 gets no Retained mark and stays an ordinary pool player. With no date of
  // birth on file the age cannot be checked, so the mark stands until the date arrives.
  const retainedFor = (masterId: string | null | undefined, dob: string | null): string | null => {
    const team = (masterId && retainedByMaster.get(masterId)) || null;
    if (!team) return null;
    const y = ageOn(dob);
    return y != null && y < RETAIN_MIN_AGE ? null : team;
  };
  const band = (dob: string | null, masterId?: string | null): AgeBand | null => {
    if (masterId && AGE_BAND_OVERRIDE[masterId]) return AGE_BAND_OVERRIDE[masterId];
    const y = ageOn(dob);
    if (y == null) return null;
    return y < 35 ? "Under 35" : y < 40 ? "35–39" : "40+";
  };
  const catOf = (dob: string | null, masterId?: string | null): Category | null => {
    if (masterId && legendByMaster.has(masterId)) return "Legend";
    const y = ageOn(dob);
    if (y == null) return null;
    if ((ageOn(dob, LEGEND_AGE_CUTOFF) ?? 0) >= LEGEND_MIN_AGE) return "Legend";
    return "A/B";
  };
  // The official category first. Someone left off the list (a non-playing owner) shows no category, not "pending".
  const grade = (r: { id: string; master_id: string | null }, dob: string | null): Category | null => {
    const c = ({ A: "A", B: "B", L: "Legend" } as Record<string, Category>)[official[spiKey(r.id, r.master_id)]];
    if (c) return c;
    const own = catOf(dob, r.master_id);
    return own === "A/B" && Object.keys(official).length ? null : own;
  };
  // Only a real CricHeroes web address becomes a link; anything else typed in the form is dropped.
  const chUrl = (...xs: (string | null | undefined)[]) => {
    for (const x of xs) {
      const t = (x ?? "").trim();
      if (!t) continue;
      const u = /^https?:\/\//i.test(t) ? t : `https://${t}`;
      try {
        const h = new URL(u);
        if (/(^|\.)(cricheroes\.(com|in)|chshare\.link)$/i.test(h.hostname)) return `https://${h.hostname}${h.pathname}${h.search}`;
      } catch {}
    }
    return null;
  };
  const fromStarts: PoolEntry[] = stalled.map((x) => {
    const m = x.master_id ? masters.get(x.master_id) : undefined;
    const st = (m?.stats ?? {}) as Record<string, unknown>;
    return {
      id: `start:${x.id}`,
      name: x.full_name,
      status: "unpaid",
      recommend: false,
      recBy: [],
      mine: false,
      viaRec: false,
      returning: x.is_returning,
      role: m?.primary_role ? [m.primary_role, m.bowling_style].filter(Boolean).join(" · ") : "Role not given yet",
      employer: null,
      designation: null,
      photo: null,
      lastTeam: m?.last_team ?? null,
      hasData: statsOn(m),
      stats: headline(m),
      cs: career(m),
      checkedOn: checked(m),
      at: x.last_active_at ?? x.created_at,
      feePaid: false,
      ageBand: band(m?.dob ?? null, x.master_id),
      cat: catOf(m?.dob ?? null, x.master_id),
      owner: (x.master_id && ownerByMaster.get(x.master_id)) || null,
      retained: retainedFor(x.master_id, m?.dob ?? null),
      keeper: /keeper/i.test(m?.primary_role ?? ""),
      tags: Array.isArray(st.ch_tags) ? (st.ch_tags as unknown[]).map(String) : [],
      roleTags: roleTags({ master: x.master_id, link: m?.cricheroes_link }),
      chLink: chUrl(m?.cricheroes_link),
    };
  });
  const fromRegs: PoolEntry[] = rows.map((r) => {
    const m = r.master_id ? masters.get(r.master_id) : undefined;
    const st = (m?.stats ?? {}) as Record<string, unknown>;
    return {
      id: r.id,
      name: r.full_name,
      status: stageOf(r),
      recommend: r.status === "under_review",
      recBy: (recs.get(r.id) ?? []).map((x) => (teamId && x.team_id === teamId ? x.team_name : "owner")),
      mine: !!teamId && (recs.get(r.id) ?? []).some((x) => x.team_id === teamId),
      viaRec: r.status === "approved" && byRec(r.admin_note),
      returning: r.is_returning,
      role: roleOf(r, m),
      employer: r.employer,
      designation: r.designation,
      photo: hallPics.get(r.id) ?? (r.photo_thumb_path
        ? (signed.get(r.photo_thumb_path) ?? null)
        : null),
      lastTeam: m?.last_team ?? null,
      hasData: statsOn(m),
      stats: headline(m),
      cs: career(m),
      checkedOn: checked(m),
      at: r.created_at,
      feePaid: r.fee_status === "verified",
      ageBand: band(r.dob ?? m?.dob ?? null, r.master_id),
      cat: grade(r, r.dob ?? m?.dob ?? null),
      owner: r.owner_team ?? ((r.master_id && ownerByMaster.get(r.master_id)) || null),
      retained: r.owner_team ? null : retainedFor(r.master_id, r.dob ?? m?.dob ?? null),
      keeper: !!r.is_keeper || /keeper/i.test(m?.primary_role ?? ""),
      tags: Array.isArray(st.ch_tags) ? (st.ch_tags as unknown[]).map(String) : [],
      roleTags: roleTags({ master: r.master_id, link: m?.cricheroes_link ?? r.cricheroes_link }),
      chLink: chUrl(m?.cricheroes_link, r.cricheroes_link),
    };
  });
  // Rejected players never reach the owners (Nikhil, 25 Nov 2026): dropped here, on the server.
  return [...fromRegs.filter((p) => p.status !== "rejected"), ...fromStarts].filter(inFinalPool).sort((a, b) => a.name.trim().localeCompare(b.name.trim(), "en", { sensitivity: "base" })); // A to Z (Nikhil, 17 Dec 2026; was newest first)
}
