import { loadOwnerActivity, istDay, KIND_LABEL, TAB_LABEL } from "@/lib/owner-activity-report";

export const dynamic = "force-dynamic";
export const metadata = { title: "Owner activity" };

// Who's using the owners' portal, and how (Nikhil, 1 Dec 2026). Logged by lib/owner-activity.ts.
const ist = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }) : "—";
const ago = (iso: string | null, now: number) => {
  if (!iso) return null;
  const m = Math.round((now - +new Date(iso)) / 60000);
  return m < 2 ? "just now" : m < 60 ? `${m} min ago` : m < 48 * 60 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
};

export default async function OwnerActivityPage() {
  const { teams, events, tableMissing, now } = await loadOwnerActivity(30);
  const real = teams.filter((t) => !t.demo);
  const days = Array.from({ length: 14 }, (_, i) => istDay(new Date(now - (13 - i) * 86400000).toISOString()));
  const feed = events.filter((e) => e.kind !== "heartbeat").slice(0, 80);
  const owner = new Map(teams.map((t) => [t.team, t.owner]));
  const activeToday = real.filter((t) => (t.perDay[days[13]] ?? 0) > 0).length;
  const active7 = real.filter((t) => t.days7 > 0).length;
  const neverIn = real.filter((t) => !t.lastSignIn).length;
  const cell = "px-2 py-1.5 text-right tabular-nums";

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Admin</p>
          <h1 className="mt-2 font-display text-2xl font-bold">Owner activity</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            How each franchise uses the owners&rsquo; portal: sign-ins, time spent, which tabs, Excel downloads, recommendations, XII saves. Last 30 days, times in IST.
          </p>
        </div>
        <a href="/spartansscout/api/admin-owner-activity" className="rounded-full border border-line px-4 py-2 text-sm font-medium hover:border-ink" download>
          ⬇ Excel report
        </a>
      </div>

      {tableMissing && (
        <p className="mt-4 rounded-[10px] border border-dashed border-gold-line bg-gold-fill px-3 py-2 text-sm text-gold">
          The activity log isn&rsquo;t switched on yet: paste <span className="num">supabase/owner_activity.sql</span> into the Supabase SQL Editor once. Until then only last sign-in is shown.
        </p>
      )}

      <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ["Franchises", real.length],
          ["Active today", activeToday],
          ["Active in 7 days", active7],
          ["Never signed in", neverIn],
        ].map(([k, v]) => (
          <div key={k} className="rounded-[12px] border border-line bg-surface px-3 py-2.5">
            <dt className="text-[0.7rem] uppercase tracking-wide text-muted">{k}</dt>
            <dd className="font-display text-2xl font-bold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-8 font-display text-lg font-bold uppercase">By franchise</h2>
      <div className="mt-2 overflow-x-auto rounded-[12px] border border-line bg-surface">
        <table className="w-full min-w-[980px] text-[0.8rem]">
          <thead className="bg-wash text-[0.68rem] uppercase tracking-wide text-muted">
            <tr>
              <th className="px-2 py-2 text-left">Franchise</th>
              <th className="px-2 py-2 text-left">Last sign-in</th>
              <th className="px-2 py-2 text-left">Last active</th>
              <th className={cell}>Days (7d)</th>
              <th className={cell}>Min (7d)</th>
              <th className={cell}>Min (30d)</th>
              <th className={cell}>Opens</th>
              <th className={cell}>Plan</th>
              <th className={cell}>Pool</th>
              <th className={cell}>SPI</th>
              <th className={cell}>Excel</th>
              <th className={cell}>Recomm.</th>
              <th className={cell}>XII saves</th>
              <th className={cell}>AI</th>
              <th className={cell}>Library</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {teams.map((t) => (
              <tr key={t.teamId} className={t.demo ? "text-muted" : ""}>
                <td className="px-2 py-1.5">
                  <b>{t.team}</b>
                  {t.demo && " (demo)"}
                  <span className="block text-[0.7rem] text-muted">{t.username ?? "No login yet"}</span>
                </td>
                <td className="px-2 py-1.5">
                  {t.lastSignIn ? ist(t.lastSignIn) : <span className="font-semibold text-red-deep">Never</span>}
                  {t.lastSignIn && <span className="block text-[0.7rem] text-muted">{ago(t.lastSignIn, now)}</span>}
                </td>
                <td className="px-2 py-1.5">
                  {ist(t.lastActive)}
                  {t.lastActive && <span className="block text-[0.7rem] text-muted">{ago(t.lastActive, now)}</span>}
                </td>
                <td className={cell}>{t.days7 || "–"}</td>
                <td className={cell}>{t.min7 || "–"}</td>
                <td className={cell}>{t.minAll || "–"}</td>
                <td className={cell}>{t.visits || "–"}</td>
                <td className={cell}>{t.tabs.plan || "–"}</td>
                <td className={cell}>{t.tabs.pool || "–"}</td>
                <td className={cell}>{t.tabs.spi || "–"}</td>
                <td className={cell}>{t.downloads || "–"}</td>
                <td className={cell}>{t.recommends ? `${t.recommends}${t.withdraws ? ` (−${t.withdraws})` : ""}` : "–"}</td>
                <td className={cell}>{t.xii || "–"}</td>
                <td className={cell}>{t.ai || "–"}</td>
                <td className={cell}>{t.library || "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-8 font-display text-lg font-bold uppercase">Minutes on the portal · last 14 days</h2>
      <div className="mt-2 overflow-x-auto rounded-[12px] border border-line bg-surface">
        <table className="w-full min-w-[760px] text-[0.75rem]">
          <thead className="text-[0.65rem] text-muted">
            <tr>
              <th className="px-2 py-1.5 text-left">Franchise</th>
              {days.map((d) => (
                <th key={d} className="px-1 py-1.5 text-center font-normal">
                  {new Date(`${d}T12:00:00+05:30`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {real.map((t) => (
              <tr key={t.teamId} className="border-t border-line">
                <td className="whitespace-nowrap px-2 py-1">{t.team}</td>
                {days.map((d) => {
                  const v = t.perDay[d] ?? 0;
                  const a = v === 0 ? 0 : Math.min(0.9, 0.18 + v / 60);
                  return (
                    <td key={d} className="px-0.5 py-0.5 text-center">
                      <span
                        className="block rounded-[4px] py-1 tabular-nums"
                        style={{ background: v ? `rgba(31,74,154,${a})` : "rgba(11,22,48,.04)", color: a > 0.5 ? "#fff" : undefined }}
                        title={`${t.team} · ${d}: ${v} min`}
                      >
                        {v || ""}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-8 font-display text-lg font-bold uppercase">Latest activity</h2>
      {feed.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Nothing logged yet.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line rounded-[12px] border border-line bg-surface text-[0.8rem]">
          {feed.map((e, i) => (
            <li key={i} className="flex flex-wrap items-baseline gap-x-3 px-3 py-1.5">
              <span className="w-[8.5rem] shrink-0 tabular-nums text-muted">{ist(e.at)}</span>
              <b>{e.team_name ?? "—"}</b>
              {owner.get(e.team_name ?? "") && <span className="text-muted">{owner.get(e.team_name ?? "")}</span>}
              <span>
                {KIND_LABEL[e.kind] ?? e.kind}
                {e.detail ? `: ${e.kind === "visit" || e.kind === "tab" ? (TAB_LABEL[e.detail] ?? e.detail) : e.detail}` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
