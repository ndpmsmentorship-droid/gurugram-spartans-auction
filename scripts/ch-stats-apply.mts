// Save CricHeroes numbers and player-type tags read from a screen recording into
// player_master.stats (merged, never replaced), copy the headline numbers to the
// player's auction-pool row and re-rank the pool. Replaces the one-off scripts
// used on 6-7 Dec 2026. Needs .env.local (NEXT_PUBLIC_SUPABASE_URL,
// SUPABASE_SERVICE_ROLE_KEY) in this repo.
//
//   node scripts/ch-stats-apply.mts scripts/data/<file>.json            # dry run: who matches, what changes
//   node scripts/ch-stats-apply.mts scripts/data/<file>.json --apply
//
// A player is matched by CricHeroes id (master link, then SLL-2 registration link),
// then by a share-link code, then by an exact name that is unique. Anything
// ambiguous is reported and skipped. Afterwards run `node scripts/master-file.mts`
// in playful-site to rebuild the master file.
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { computeIndices } from "../src/lib/scout/rankings.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const env: Record<string, string> = {};
for (const l of fs.readFileSync(path.join(ROOT, ".env.local"), "utf8").split("\n")) {
  const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb: any = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const file = process.argv.slice(2).find((a) => !a.startsWith("--"));
if (!file) throw new Error("Give the data file: node scripts/ch-stats-apply.mts scripts/data/<file>.json [--apply]");
const APPLY = process.argv.includes("--apply");
const SEASON = "SDLL-S2";
const BY = "Claude · CricHeroes";

type Entry = { ch_id: string; ch_name: string; names: string[]; share?: string; link: string; stats: Record<string, unknown> };
const entries: Entry[] = JSON.parse(fs.readFileSync(path.resolve(file), "utf8")).players;

const chId = (link: string | null | undefined) => link?.match(/player-profile\/(\d+)/)?.[1] ?? null;
const nameKey = (n: string | null | undefined) => (n ?? "").toLowerCase().replace(/\s+/g, " ").trim();
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function all(table: string, cols: string, filter?: (q: any) => any): Promise<any[]> {
  const out = [];
  for (let o = 0; ; o += 1000) {
    let q = sb.from(table).select(cols).order("id").range(o, o + 999);
    if (filter) q = filter(q);
    const { data, error } = await q;
    if (error) throw new Error(`${table}: ${error.message}`);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

const masters = await all("player_master", "id, full_name, cricheroes_link, stats");
const regs = await all("registrations", "*", (q) => q.eq("season", SEASON));
const pool = await all("scout_players", "id, full_name, cricheroes_link, source_id");

let saved = 0, poolTouched = 0;
for (const e of entries) {
  const names = new Set(e.names.map(nameKey));
  const linkHit = (l: string | null | undefined) => chId(l) === e.ch_id || (!!e.share && !!l && l.includes(e.share));
  const regHits = regs.filter((r) => linkHit(r.cricheroes_link));
  const reg = regHits.length === 1 ? regHits[0] : (() => {
    const byName = regs.filter((r) => names.has(nameKey(r.full_name)));
    return regHits.length === 0 && byName.length === 1 ? byName[0] : null;
  })();
  let mHits = masters.filter((m) => linkHit(m.cricheroes_link));
  if (!mHits.length && reg?.master_id) mHits = masters.filter((m) => m.id === reg.master_id);
  if (!mHits.length) mHits = masters.filter((m) => names.has(nameKey(m.full_name)));
  // Two master rows with the same profile (a duplicate): the one this registration is linked to wins.
  if (mHits.length > 1 && reg?.master_id && mHits.some((m) => m.id === reg.master_id)) mHits = mHits.filter((m) => m.id === reg.master_id);
  if (mHits.length > 1 || regHits.length > 1) {
    console.log(`SKIP ${e.ch_name} (${e.ch_id}): ambiguous — masters: ${mHits.map((m) => `${m.full_name} ${m.id}`).join(" | ")}; registrations: ${regHits.length}`);
    continue;
  }
  let master = mHits[0] ?? null;
  if (!master && !reg) {
    console.log(`SKIP ${e.ch_name} (${e.ch_id}): no master row and no SLL-2 registration found`);
    continue;
  }
  if (reg?.master_id && master && reg.master_id !== master.id) {
    console.log(`SKIP ${e.ch_name} (${e.ch_id}): registration ${reg.id} points at another master (${reg.master_id}) than the one matched (${master.id})`);
    continue;
  }

  const before = (master?.stats ?? {}) as Record<string, unknown>;
  const stats = { ...before, ...e.stats, _updated: new Date().toISOString(), _by: BY };
  const diff = ["matches", "runs", "wickets"].map((k) => `${k} ${before[k] ?? "—"} → ${e.stats[k]}`).join(", ");
  const oldTags = Array.isArray(before.ch_tags) ? (before.ch_tags as unknown[]).join(" · ") : "—";
  console.log(`${master ? `${master.full_name} [master ${master.id}]` : `${reg.full_name} [NEW master from registration ${reg.id}]`}: ${diff}; tags ${oldTags} → ${(e.stats.ch_tags as string[]).join(" · ")}${reg ? ` (registration ${reg.status})` : " (no SLL-2 registration)"}`);
  if (!APPLY) continue;

  if (master) {
    const patch: Record<string, unknown> = { stats, updated_at: new Date().toISOString() };
    if (!chId(master.cricheroes_link)) patch.cricheroes_link = e.link;
    const { error } = await sb.from("player_master").update(patch).eq("id", master.id);
    if (error) throw new Error(`${e.ch_name}: ${error.message}`);
  } else {
    const { data, error } = await sb.from("player_master").insert({
      full_name: reg.full_name, phone: reg.phone, email: reg.email, dob: reg.dob, cricheroes_link: e.link,
      linkedin_link: reg.linkedin_link, batting_style: reg.batting_hand, bowling_style: reg.bowling_type,
      seasons: [], source: "SLL-2 registration", stats,
    }).select("id, full_name").single();
    if (error) throw new Error(`${e.ch_name}: ${error.message}`);
    master = data;
  }
  if (reg && !reg.master_id) {
    const { error } = await sb.from("registrations").update({ master_id: master.id }).eq("id", reg.id);
    if (error) throw new Error(`${e.ch_name}: ${error.message}`);
  }
  saved++;

  const rows = pool.filter((p) => (reg && p.source_id === `reg:${reg.id}`) || chId(p.cricheroes_link) === e.ch_id);
  const byName = rows.length ? rows : pool.filter((p) => names.has(nameKey(p.full_name)));
  if (byName.length !== 1) {
    console.log(`   pool: ${byName.length ? "more than one row matches, left alone" : "not in the auction pool"}`);
    continue;
  }
  const s = e.stats as Record<string, number | string>;
  const { error } = await sb.from("scout_players").update({
    bat_matches: s.matches, runs: s.runs, highest_score: String(s.highest), bat_avg: s.bat_avg, bat_sr: s.bat_sr,
    fifties: s.fifties, wickets: s.wickets, economy: s.economy, bowl_avg: s.bowl_avg, catches: s.catches,
  }).eq("id", byName[0].id);
  if (error) throw new Error(`${e.ch_name} (pool): ${error.message}`);
  poolTouched++;
}

if (APPLY && poolTouched) {
  // Same as recomputeAllIndices() (src/lib/scout/recompute.ts): ranks are relative to the whole pool.
  const rows = await all("scout_players", "*");
  const idx = computeIndices(rows);
  const { error } = await sb.from("scout_players").upsert(rows.map((r, i) => ({ id: r.id, full_name: r.full_name, ...idx[i] })), { onConflict: "id" });
  if (error) throw new Error(error.message);
  console.log(`indices recomputed for ${rows.length} pool rows`);
}
console.log(APPLY ? `saved ${saved} players, ${poolTouched} pool rows updated` : "dry run — pass --apply to write");
