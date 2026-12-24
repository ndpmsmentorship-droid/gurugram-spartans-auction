// SLL-2 match calendar as a one-page A4 PDF per franchise, for a quick WhatsApp share (Nikhil, 24 Dec 2026).
// The team's own matches on top, then every fixture weekend by weekend with the team's rows marked.
// Also "all.pdf": every fixture, no team marked. Uploaded to owners-private/reports/calendar/<key>.pdf and served by
// /api/reports/calendar?team=<name>. Re-run after any fixture change:
//   npx -y tsx --conditions=react-server --env-file=.env.local scripts/calendar-pdf.mts
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadMatchCalendar, type CalFixture } from "../src/lib/match-calendar";
import { createAdminClient } from "../src/lib/supabase/admin";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const ROOT = path.resolve(import.meta.dirname, "..");
const out = fs.mkdtempSync(path.join(os.tmpdir(), "sll2-cal-"));
const cal = await loadMatchCalendar(true);
if (!cal.published) throw new Error("calendar not published");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const d = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(`${iso}T00:00:00+05:30`).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", ...o });
const time = (slot: string) => { const [h, m] = slot.split(":").map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
const stage = (f: CalFixture) => (f.stage === "semi" ? "Semi-final" : f.stage === "final" ? "Final" : f.stage === "third" ? "Third place" : f.group ?? "League");
const logo = (s: CalFixture["home"]) => (s.logo ? `file://${path.join(ROOT, "public", s.logo.replace(/^\/spartansscout\//, ""))}` : null);
const crest = (s: CalFixture["home"], px: number) => {
  const src = logo(s);
  return src ? `<img src="${src}" style="width:${px}px;height:${px}px">` : `<i class="q" style="width:${px}px;height:${px}px">?</i>`;
};
const font = (f: string) => `file://${path.join(ROOT, "src/app/fonts", f)}`;
const first = cal.fixtures[0].date, last = cal.fixtures.at(-1)!.date;
const span = `${d(first, { day: "numeric", month: "short" })} – ${d(last, { day: "numeric", month: "short", year: "numeric" })}`;

const weekends = (() => {
  const m = new Map<string, CalFixture[]>();
  for (const f of cal.fixtures) {
    const x = new Date(`${f.date}T00:00:00Z`);
    const k = new Date(x.getTime() - (x.getUTCDay() === 0 ? 86400000 : 0)).toISOString().slice(0, 10);
    m.set(k, [...(m.get(k) ?? []), f]);
  }
  return [...m.values()];
})();

function page(team: { id: string; name: string; logo: string | null } | null) {
  const mine = team ? cal.fixtures.filter((f) => f.home.id === team.id || f.away.id === team.id) : [];
  const isMine = (f: CalFixture) => !!team && (f.home.id === team.id || f.away.id === team.id);
  const ours = mine.map((f) => {
    const opp = f.home.id === team!.id ? f.away : f.home;
    return `<tr><td class="dt"><b>${d(f.date, { weekday: "short", day: "numeric", month: "short" })}</b></td><td class="tm">${time(f.slot)}</td>
      <td class="vs">v ${crest(opp, 22)}<b>${esc(opp.name)}</b></td><td class="st">${esc(stage(f))} · M${f.no}</td></tr>`;
  }).join("");
  const fixtures = weekends.map((fs, i) => {
    const fin = fs.every((f) => f.stage !== "group");
    const a = fs[0].date, b = fs.at(-1)!.date;
    const rest = team && !fin && !fs.some(isMine);
    return `<div class="wk"><h4>${fin ? "Finals weekend" : `Weekend ${i + 1}`} <small>${a === b ? d(a, { day: "numeric", month: "short" }) : `${d(a, { day: "numeric" })}–${d(b, { day: "numeric", month: "short" })}`}</small>${rest ? `<em>Rest weekend</em>` : ""}</h4>
      ${fs.map((f) => `<div class="fx${isMine(f) ? " me" : ""}"><span class="fd">${d(f.date, { weekday: "short" })} ${time(f.slot).replace(":00", "")}</span>
        <span class="ft">${crest(f.home, 14)}${esc(f.home.name)} <i>v</i> ${crest(f.away, 14)}${esc(f.away.name)}</span><span class="fn">M${f.no}</span></div>`).join("")}</div>`;
  }).join("");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${team ? esc(team.name) + " · " : ""}SLL-2 match calendar</title><style>
@font-face{font-family:Oswald;src:url(${font("oswald.woff2")})}
@font-face{font-family:Jost;src:url(${font("jost.woff2")})}
@font-face{font-family:Mono;src:url(${font("jetbrainsmono.woff2")})}
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Jost,sans-serif;color:#0b1630;width:210mm;height:297mm;overflow:hidden;font-size:10.5px}
.hd{background:linear-gradient(135deg,#14274e,#0b1630);color:#fff;padding:9mm 11mm 8mm;display:flex;align-items:center;gap:6mm}
.hd img{width:24mm;height:24mm}
.k{font-family:Mono;font-size:8.5px;letter-spacing:.16em;text-transform:uppercase;color:#f3cf6b}
h1{font-family:Oswald;text-transform:uppercase;font-size:30px;line-height:1.05;margin-top:2mm}
.sub{margin-top:1.5mm;color:#dfe7f6;font-size:11px}
.bd{padding:6mm 11mm 0}
h2{font-family:Oswald;text-transform:uppercase;font-size:15px;letter-spacing:.02em;margin-bottom:2mm}
h2 small{font-family:Jost;text-transform:none;font-size:10px;color:#5b6577;margin-left:2mm;font-weight:400}
table{width:100%;border-collapse:collapse;margin-bottom:5mm}
td{padding:1.6mm 2mm;border-top:1px solid #e3e8f0;vertical-align:middle;font-size:11px}
tr:nth-child(odd) td{background:#fdeceb}
td.dt{width:30mm}td.tm{width:20mm;font-family:Mono;font-size:10px}td.st{text-align:right;font-family:Mono;font-size:9px;color:#5b6577}
td.vs img,td.vs .q{vertical-align:middle;margin:0 2mm 0 1mm}
.cols{columns:2;column-gap:7mm}
.wk{break-inside:avoid;margin-bottom:2.6mm}
.wk h4{font-family:Oswald;text-transform:uppercase;font-size:11px;letter-spacing:.03em;border-bottom:1.5px solid #0b1630;padding-bottom:.6mm;margin-bottom:.4mm;display:flex;align-items:baseline;gap:2mm}
.wk h4 small{font-family:Jost;text-transform:none;font-size:9px;color:#5b6577}
.wk h4 em{margin-left:auto;font-style:normal;font-family:Mono;font-size:7.5px;color:#9a6b12;background:#fbf3df;padding:.3mm 1.6mm;border-radius:8px}
.fx{display:flex;align-items:center;gap:1.5mm;padding:.75mm 1mm;font-size:9px;border-bottom:1px solid #eef1f6}
.fx.me{background:#fdeceb;box-shadow:inset 2px 0 0 #bc2423;font-weight:600}
.fd{width:15mm;font-family:Mono;font-size:7.6px;color:#5b6577;flex-shrink:0}
.ft{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ft img,.ft .q{vertical-align:-3px;margin-right:1mm}
.ft i{font-style:normal;color:#9aa3b2;margin:0 1mm}
.fn{font-family:Mono;font-size:7.5px;color:#9aa3b2}
.q{display:inline-grid;place-items:center;border-radius:50%;background:#eef1f6;color:#9aa3b2;font-style:normal;font-size:8px}
.ft{line-height:1.2}
.foot{position:absolute;bottom:6mm;left:11mm;right:11mm;font-size:8.5px;color:#5b6577;display:flex;justify-content:space-between;border-top:1px solid #e3e8f0;padding-top:2mm}
</style></head><body>
<div class="hd">${team?.logo ? `<img src="${logo({ id: team.id, name: team.name, logo: team.logo })}">` : ""}<div>
  <p class="k">Shanti Devi Legend&rsquo;s League · Season 2 · Match calendar</p>
  <h1>${team ? esc(team.name) : "SLL-2 Fixtures"}</h1>
  <p class="sub">${span} · ${esc(cal.venue)}</p></div></div>
<div class="bd">
${team ? `<h2>Our matches <small>${mine.length} league matches · semi-finals 13 Mar · final 14 Mar</small></h2><table>${ours}</table>` : ""}
<h2>All fixtures <small>Three slots a day: 8 AM, 11:30 AM and 3 PM${team ? " · our matches marked" : ""}</small></h2>
<div class="cols">${fixtures}</div></div>
<div class="foot"><span>Times are IST. All matches at ${esc(cal.venue)}.</span><span>playfulventures.co.in</span></div>
</body></html>`;
}

const teams = new Map<string, { id: string; name: string; logo: string | null }>();
for (const f of cal.fixtures) for (const s of [f.home, f.away]) if (s.id) teams.set(s.id, { id: s.id, name: s.name, logo: s.logo });
const keyOf = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const sb = createAdminClient();
const only = process.argv[2]; // a key to build just one (for a look), no upload
for (const t of [null, ...teams.values()]) {
  const key = t ? keyOf(t.name) : "all";
  if (only && key !== only) continue;
  const html = path.join(out, `${key}.html`), pdf = path.join(out, `${key}.pdf`);
  fs.writeFileSync(html, page(t));
  execFileSync(CHROME, ["--headless", "--disable-gpu", "--allow-file-access-from-files", "--no-pdf-header-footer", `--print-to-pdf=${pdf}`, `file://${html}`], { stdio: "ignore" });
  if (only) { console.log(pdf); continue; }
  const { error } = await sb.storage.from("owners-private").upload(`reports/calendar/${key}.pdf`, fs.readFileSync(pdf), { contentType: "application/pdf", cacheControl: "0", upsert: true });
  console.log(key, error?.message ?? "uploaded");
}
