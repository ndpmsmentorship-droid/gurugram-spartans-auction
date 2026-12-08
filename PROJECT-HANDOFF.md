# Project Handoff — SDLL Cricket Platform (auction + ball library)

_For a new maintainer taking over the whole cricket project. Assembled 2026-09-09 from each
repo's own HANDOFF. **Scope: cricket only** — everything SMIFE / smife.in / the education-LMS,
screeners, trading dashboard and intraday app is OUT of scope and should be left untouched._

> ⚠️ **This was written on a laptop that may not be the latest machine.** Nikhil works across
> several machines and clip/tagging work is not all in git. Before trusting anything below,
> `git fetch` both repos and re-read each repo's own `HANDOFF.md` at `origin/main`; if you have
> access to Nikhil's Mac, its `~/spartans-tools/` and `~/Downloads/spartans-library/` hold
> pipeline + match source that is **not in GitHub**.

---

## 1. What this is (plain language)

Two connected things for the **Shanti Devi Legend's League (SDLL)** cricket league:

1. **Auction + Scout app** — a live player-auction site (12 team owners bid in real time) plus a
   scouting pool with player profiles, stats and analytics. **Live in production.**
2. **Ball Library** — a broadcast-style site where you pick any player and watch every ball
   they've played, with pitch maps, shot placement and discipline stats. Password-gated. **Live
   and actively growing** (matches are being tagged one by one).

They share the **Gurugram Spartans / SDLL** world but are **separate codebases with separate
deploy paths** (details below).

---

## 2. Live URLs

| Thing | URL | Notes |
|---|---|---|
| Auction board (public) | https://www.ndpms.in/spartansscout/auction | 12 SDLL teams, live via Supabase Realtime |
| Auctioneer console | https://www.ndpms.in/spartansscout/admin/auction | login `auctioneer@shantidevi.com` (admin) |
| Squad / scout / schedule | `/spartansscout/squad`, `/scout`, `/schedule` | scout pool is login-gated |
| SDLL landing | https://www.ndpms.in/sdll | league landing page |
| **Ball Library** | https://www.ndpms.in/spartans | **team-password gate** (name + password) |
| Ball Library taggers | `/spartans/s6-tagger.html`, `/s6-runs.html`, `/s6-shots.html` | live web tools, no checkout needed to tag |

---

## 3. Repos (GitHub org `ndpmsmentorship-droid`)

| Repo | In scope? | What (cricket parts) |
|---|---|---|
| **gurugram-spartans-auction** | ✅ fully | The auction + scout Next.js app. Its own detailed `HANDOFF.md` is the source of truth. |
| **ycwism-lms** | ⚠️ partly | Hosts the **Ball Library** (`public/spartans/`), the **`/sdll`** landing, and the **rewrite** that serves the auction app at `ndpms.in/spartansscout` (`next.config.ts`). **The rest of this repo is the SMIFE LMS — OUT of scope, leave it alone.** |
| **spartans-tools** | ✅ (Mac only) | The ball-library tagging + clip-cutting pipeline. **Not in GitHub yet** — lives on Nikhil's Mac (`~/spartans-tools/`, ~2.8 GB, mostly regenerable video). Needed only to *build/cut* new clips, not to tag. |

---

## 4. Access the friend will need

- **GitHub**: membership in org `ndpmsmentorship-droid`, or a PAT with repo access to the two repos.
- **Supabase (auction DB)**: project ref **`hlouwxtyotrmlehaxgav`** → dashboard → Settings → API for
  the anon + service_role keys. (This backs the auction/scout app.)
- **Vercel**:
  - Auction app → Vercel project **`gurugram-spartans-auction`**, team `nikhil-dhingra-s-projects`.
    **No Git integration — deploys via CLI only.**
  - `ycwism-lms` → **auto-deploys `main`** on push.
- **SDLL platform login** (for the pool importer): `SDLL_EMAIL` / `SDLL_PASSWORD` — see the exact
  values in `gurugram-spartans-auction/HANDOFF.md` (kept there as the single secret source).
- **Ball Library team password** and the **auctioneer login** — likewise in the auction repo HANDOFF.
- **Match source** for new ball-library matches (videos, scorecards) — on Nikhil's Mac, not git.

> Secrets are intentionally **not duplicated here.** They live in `gurugram-spartans-auction/HANDOFF.md`
> and the Supabase/Vercel dashboards. Rotate the GitHub PAT that was shared in chat during setup.

---

## 5. Setup & deploy

### Auction + Scout app (`gurugram-spartans-auction`)
1. Clone; `npm install` (Node ≥ 20).
2. Create `.env.local` (git-ignored) — Supabase URL + anon + service_role, `SDLL_EMAIL`,
   `SDLL_PASSWORD`. **Do NOT set `SPARTANS_DEV_FIXTURE`** (dev stub that bypasses the real DB).
3. `npm run dev` → http://localhost:3000/spartansscout (note the basePath).
4. **Deploy (CLI only):** `vercel login` → `vercel link --yes --project gurugram-spartans-auction`
   → `vercel deploy --prod --yes`. Production env vars already set on the project — don't recreate.
5. Importer: `node scripts/import-sdll.mts` (clean-slate upsert of the SDLL pool; idempotent).
   ⛔ Do **not** run the SCCL-era importers (`import-from-api.mts`, `import-final-list.mts`).

### Ball Library (inside `ycwism-lms`)
- The site is **static** under `public/spartans/`. Deploy = **commit + push `ycwism-lms` main**
  (Vercel auto-deploys ~15–60s). ⚠️ Commit author **must** be `ndpmsmentorship@ndpms.in` or Vercel
  silently blocks the build.
- **But the source is built on the Mac.** `public/spartans/` is a copy produced by the
  `~/spartans-tools/` pipeline (`build_library.py` / `build_index.py` etc., then `cp -R site/*`).
  Editing `public/spartans/` directly is only a hotfix — the next Mac build overwrites it. Durable
  changes go in `spartans-tools` on the Mac.
- **Tagging needs no checkout** — the three taggers are live web pages that save to browser
  localStorage; move a match between machines by exporting/importing the JSON.

---

## 6. Architecture (how the pieces connect)

- The auction app is a **Next.js 16 / React 19 / Supabase** app with `basePath: "/spartansscout"`.
  It's exposed at `ndpms.in/spartansscout` via a **rewrite in `ycwism-lms`'s `next.config.ts`** —
  so `ycwism-lms` is the front door for `ndpms.in`, and the auction app is proxied under it.
- Auction data lives in **Supabase** (`hlouwxtyotrmlehaxgav`): pool `scout_players`, `teams`,
  live-bidding engine (`auction_lot` / `auction_event` + SECURITY DEFINER fns `put_up_lot` /
  `place_raise` / `hammer_lot` / `pass_lot` / `undo_last_sale`), `fixtures`/`schedule_config`.
- The **Ball Library** is fully static (HTML + `manifest.json` + per-player `.mp4` + per-ball logs);
  no server. It reads an **inline `var M={…}` inside `index.html`** at runtime (the `.json` beside
  it must be kept in step — `merge_both.mjs` writes both).

---

## 7. Current status (latest)

### Auction + Scout (stable since ~2026-08-17, tip `2dbea61`)
- Rebranded/cut over from SCCL Season 6 to **SDLL Season 2** on 2026-08-14; **auction was run live.**
- **12 teams** (Group A/B), purse ₹3,00,000 base / ₹4,50,000 max; category rules enforced
  (A+/A/B/Special). Multi-team **owner logins** (admin-created) with per-team squads.
- **295-player pool** imported clean-slate from the SDLL platform.
- **Match-schedule portal** (`/schedule`, `/admin/schedule`) — round-robin generator, points table,
  xlsx export. Needs `supabase/schedule_schema.sql` run once if a fresh DB.
- `reg_status` lifecycle (registered/verified/rejected) + Airy pastel Navy/Amber theme.

### Ball Library (growing through 2026-09-08)
- Multi-league nav (Leagues → Seasons → Groups → Teams), password gate, batting/bowling split,
  **discipline cards**, **Season 6 leaderboard**, player profiles with pitch maps + shot placement.
- Matches in the library: SCCL S5 (Gurugram Spartans QF/SF/Final) + **SDLL S6 M1, M2, M3** (pitch
  maps complete, teams on the board). New `/sdll` landing page; player photos proxied.

---

## 8. Open / pending work

### Auction + Scout
- Projector mode for the public board (venue screen).
- Restyle secondary pages (`/login`, `/my-team`, `/players`, `/jersey`, `/scout/import`) to the SDLL brand.
- Organizer **purse top-up** control (currently manual SQL on `teams.purse_total/remaining`).
- Re-run `import-sdll.mts` before any fresh auction to catch late registrations.

### Ball Library (from `public/spartans/HANDOFF.md` + `TAGGING-PROTOCOL.md`)
- **In progress: S6 M2 — Bengal Tigers vs Jaipur Royals.** Commentary carries shot direction, so the
  wagon wheel is free (run the shot tagger in **Pitch-only** mode). Still needed from Nikhil: the
  **match YouTube link** and **scorecard PDF**; source clips are on his first machine only.
- **Pitch-map length bands aren't calibrated** to real yardage (everything reads "GOOD") — labels can
  be re-derived from raw `pt.y` without re-tagging; **ask Nikhil before changing** (it reframes his
  bowlers' lengths).
- `bowler_types.json` incomplete (12 entries); comms print the type on every bowling change — harvest
  more. CricHeroes is NOT authoritative; owner corrections are `"src":"nikhil"`.
- Move library videos **off-repo** (object storage) — `ycwism-lms` `.git` bloats ~600 MB per deploy.
- **Profile ↔ Library cross-link** (not started): a "Ball Library" button on `/scout/[id]` ↔
  "Analysis ↗" back to the auction profile (map by name; a handful of near-matches to hardcode).

---

## 9. The detailed source-of-truth docs (read these next)

- `gurugram-spartans-auction/HANDOFF.md` — full auction/scout context, secrets, new-machine setup,
  the SDLL cutover notes, and the deploy recipe.
- `ycwism-lms/public/spartans/HANDOFF.md` — ball-library status, per-match progress, merge step.
- `ycwism-lms/public/spartans/TAGGING-PROTOCOL.md` — the complete tagging method (frames → reconstruct
  → verify vs scorecard → tag → merge → deploy).
- Each repo's own `HANDOFF.md` is kept current per-machine; **this file is the orientation layer over them.**
