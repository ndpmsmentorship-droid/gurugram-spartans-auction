"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import TeamCrest from "@/app/TeamCrest";
import { KIT_DEADLINE, KIT_DEADLINE_TEXT, KIT_SIZES, MAX_EXTRAS, MAX_QTY, cleanFor, extraProblems, type ExtraRow, LETTER_OF, LOWER_LETTER_OF, LOWER_SIZE_LETTERS, SIZE_LETTERS, SLEEVES, cleanName, cleanNumber, kitProblems, isReady, type KitRow } from "@/lib/kit-rules";
import type { KitPlayer, KitSummary } from "@/lib/team-kit";
import { saveKitRow, saveKitExtras, submitKit } from "./kit-actions";
import { markSent } from "@/app/admin/kit-links/actions";

// Team kit (Nikhil, 21 Dec 2026): the name on each jersey is the player's FATHER's name. Owners check what players
// gave on the registration form and fix it; the League sends the full list to the kit maker. Sizes on the maker's
// 28–44 chart (from S–4XL on the form, see src/lib/team-kit.ts). No shorts.
const CATS = { A: "Category A", B: "Category B", L: "Legend" } as const;
const HOW = { owner: "Owner", retained: "Retained", bought: "Bought" } as const;
const SIZE_ROWS = ["28", "30", "32", "34", "36", "38", "40", "42", "44"];
const TSHIRT: [string, number[]][] = [
  ["Length", [22, 23, 24, 25, 26, 27, 28, 29, 30]],
  ["Chest", [14.5, 15.5, 16.5, 17.5, 18.5, 19.5, 20.5, 21.5, 22.5]],
  ["Bottom", [14.5, 15.5, 16.5, 17.5, 18.5, 19.5, 20.5, 21.5, 22.5]],
  ["Arm hole", [7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11]],
  ["Shoulder", [10.5, 11.5, 12.5, 13.5, 14.5, 15.5, 16.5, 17.5, 18.5]],
  ["Sleeve, half", [7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11]],
  ["Sleeve, full", [19.5, 20.5, 21, 22, 23, 24, 25, 25, 26]],
];
const LOWER: [string, number[]][] = [
  ["Length", [28, 30, 32, 34, 36, 38, 40, 42, 44]],
  ["Waist", [21.5, 22.5, 23.5, 24.5, 25.5, 26.5, 27.5, 28.5, 29.5]],
  ["Thighs", [11, 11.5, 12, 12.5, 13, 13.5, 14.5, 15.5, 16.5]],
  ["Bottom hole", [7, 7.5, 8, 8.5, 9, 9.5, 10, 10, 10]],
  ["Rise", [11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15]],
];
const sizeLabel = (s: string, lower = false) => { const l = (lower ? LOWER_LETTER_OF : LETTER_OF)[s]; return l ? `${s} (${l})` : s; };

type Props = {
  team: string;
  logo: string | null;
  players: KitPlayer[] | null;
  extras: ExtraRow[]; // extra sets the franchise orders beyond its squad
  submittedAt: string | null;
  canEdit: boolean;
  wa?: Record<string, string> | null; // admin only: reg → WhatsApp link with the player's kit link
  league: { teams: KitSummary[]; sizes: { tshirt: Record<string, number>; lower: Record<string, number> }; rows: (KitPlayer & { team: string })[] | null; extras: (ExtraRow & { team: string })[] | null };
};

function csv(rows: (string | number)[][], file: string) {
  const body = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\ufeff" + body], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: file });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const HEAD = ["Franchise", "Player", "Category", "Father's name (on jersey)", "Number", "T-shirt", "Sleeves", "Lower", "Quantity"];
const line = (team: string, p: KitPlayer) => [team, p.player, CATS[p.cat], p.name, p.number, p.tshirt, p.sleeves, p.lower, 1];
const xline = (team: string, e: ExtraRow) => [team, `Extra: ${e.for}`, "Extra kit", e.name, e.number, e.tshirt || "Not needed", e.sleeves, e.lower || "Not needed", e.qty];
const newId = () => Math.random().toString(36).slice(2, 10);

function Chart({ title, rows }: { title: string; rows: [string, number[]][] }) {
  return (
    <div className="min-w-0">
      <h4 className="font-display text-base uppercase tracking-wide">{title}</h4>
      <div className="mt-2 overflow-x-auto rounded-[10px] border border-line">
        <table className="w-full text-center text-[0.8rem] tabular-nums">
          <thead className="bg-wash">
            <tr><th className="px-2 py-1.5 text-left font-mono text-[0.7rem] uppercase">Size</th>{SIZE_ROWS.map((s) => <th key={s} className="px-1.5 py-1.5 font-mono text-[0.75rem]">{s}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map(([n, v]) => (
              <tr key={n} className="border-t border-line even:bg-[#f6f9fe]"><td className="whitespace-nowrap px-2 py-1.5 text-left font-medium">{n}</td>{v.map((x, i) => <td key={i} className="px-1.5 py-1.5">{x}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function TeamKit({ team, logo, players, extras: ex0, submittedAt: sub0, canEdit, league, wa }: Props) {
  const [rows, setRows] = useState<KitPlayer[]>(players ?? []);
  const [state, setState] = useState<Record<string, "saving" | "saved" | string>>({});
  const [submittedAt, setSubmittedAt] = useState(sub0);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const latest = useRef(rows);
  useEffect(() => { latest.current = rows; }, [rows]);
  const [extras, setExtras] = useState<ExtraRow[]>(ex0 ?? []);
  const [exState, setExState] = useState<"saving" | "saved" | string | null>(null);
  const exTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const exLatest = useRef(extras);
  useEffect(() => { exLatest.current = extras; }, [extras]);
  const exChecked = useMemo(() => extras.map((e) => ({ ...e, problems: extraProblems(e) })), [extras]);
  const exBad = exChecked.filter((e) => e.problems.length).length;
  const exQty = extras.reduce((a, e) => a + e.qty, 0);

  function saveExtras(next: ExtraRow[], now = false) {
    if (!canEdit) return;
    setExtras(next);
    exLatest.current = next;
    setExState("saving");
    clearTimeout(exTimer.current);
    exTimer.current = setTimeout(() => {
      saveKitExtras(team, exLatest.current)
        .then((r) => setExState(r.error ?? "saved"))
        .catch(() => setExState("Not saved: check your connection"));
    }, now ? 0 : 700);
  }
  function editExtra(id: string, field: keyof ExtraRow, value: string) {
    const v = field === "name" ? cleanName(value) : field === "number" ? cleanNumber(value) : field === "for" ? cleanFor(value) : value;
    saveExtras(exLatest.current.map((e) => (e.id === id ? { ...e, [field]: field === "qty" ? Math.max(1, Math.min(MAX_QTY, Number(v) || 1)) : v } : e)));
  }

  const checked = useMemo(() => rows.map((p) => ({ ...p, problems: kitProblems(p) })), [rows]);
  const ready = checked.filter((p) => isReady(p.problems)).length;
  const toFix = checked.filter((p) => !isReady(p.problems)).length + exBad;

  function edit(reg: string, field: keyof KitRow, value: string) {
    if (!canEdit) return;
    const v = field === "name" ? cleanName(value) : field === "number" ? cleanNumber(value) : value;
    setRows((rs) => rs.map((p) => (p.reg === reg ? { ...p, [field]: v } : p)));
    setState((s) => ({ ...s, [reg]: "saving" }));
    clearTimeout(timers.current[reg]);
    timers.current[reg] = setTimeout(() => {
      const p = latest.current.find((x) => x.reg === reg);
      if (!p) return;
      saveKitRow(team, reg, { name: p.name.trim(), number: p.number, tshirt: p.tshirt, sleeves: p.sleeves, lower: p.lower })
        .then((r) => setState((s) => ({ ...s, [reg]: r.error ?? "saved" })))
        .catch(() => setState((s) => ({ ...s, [reg]: "Not saved: check your connection" })));
    }, 700);
  }

  const input = "h-10 w-full rounded-[8px] border border-line bg-white px-2.5 text-sm disabled:bg-transparent disabled:opacity-100";
  const totals = (k: "tshirt" | "lower") => [...KIT_SIZES].map((s) => league.sizes[k][s] ?? 0);
  const leagueDone = league.teams.reduce((a, t) => a + t.ready, 0);
  const leagueAll = league.teams.reduce((a, t) => a + t.total, 0);

  return (
    <div className="mx-auto max-w-[1100px] space-y-6">
      <header className="flex items-center gap-3 sm:gap-4">
        <TeamCrest name={team} logoUrl={logo} size={60} />
        <div className="min-w-0">
          <h1 className="text-[1.8rem] leading-none sm:text-[2.6rem]">Team kit</h1>
          <p className="mt-1.5 text-sm text-muted">{team} · jersey names, numbers and sizes</p>
        </div>
      </header>

      {players && <KitDeadline submittedAt={submittedAt} />}

      {players && (
        <section className="rounded-[16px] border border-line bg-surface p-4 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="label-mono">Step 1 · your squad</p>
              <h2 className="mt-1 font-display text-2xl uppercase">Father’s names, numbers and sizes</h2>
              <p className="mt-1 text-sm text-muted">
                This season each jersey carries the player’s <b className="text-ink">father’s name</b>. We’ve filled in what each player gave when they registered, with sizes converted to the maker’s chart below. Check every row and fix anything that’s wrong.{canEdit ? " Changes save as you type." : ""}
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-4xl leading-none tabular-nums">{ready} <span className="text-base text-muted">of {rows.length} ready</span></p>
              <div className="ml-auto mt-2 h-2 w-48 overflow-hidden rounded-full bg-wash"><div className="h-full bg-up" style={{ width: `${rows.length ? (ready / rows.length) * 100 : 0}%` }} /></div>
              <p className="mt-1.5 text-xs text-muted">{submittedAt ? `Submitted ${new Date(submittedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}` : "Not submitted yet"}</p>
            </div>
          </div>

          <div className="mt-5 hidden grid-cols-[minmax(0,1.5fr)_minmax(0,1.4fr)_70px_100px_90px_100px] gap-2 border-b border-line pb-2 font-mono text-[0.7rem] uppercase tracking-wide text-faint md:grid">
            <span>Player</span><span>Father’s name (on jersey)</span><span>No.</span><span>T-shirt</span><span>Sleeves</span><span>Lower</span>
          </div>
          <ul className="divide-y divide-line">
            {checked.map((p, i) => {
              const st = state[p.reg];
              const bad = !isReady(p.problems);
              return (
                <li key={p.reg} className="py-3">
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1.4fr)_70px_100px_90px_100px] md:items-center">
                    <div className="col-span-2 min-w-0 md:col-span-1">
                      <p className="font-semibold leading-tight"><span className="mr-1.5 font-mono text-xs text-faint">{i + 1}</span>{p.player}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.78rem] text-muted">
                        <span>{CATS[p.cat]} · {HOW[p.how]}</span>
                        {p.ok && <span className="rounded-full bg-[#e3f1e8] px-2 py-0.5 font-mono text-[0.68rem] text-up">Player OK’d</span>}
                        {wa && (wa[p.reg]
                          ? <a href={wa[p.reg]} target="_blank" rel="noreferrer" onClick={() => { markSent(p.reg).then((r) => { if (r.error) setMsg(`${p.player}: send not recorded (${r.error})`); }).catch(() => setMsg(`${p.player}: send not recorded`)); }} className="rounded-full bg-[#25D366] px-2.5 py-0.5 text-[0.72rem] font-semibold text-white hover:opacity-90">WhatsApp</a>
                          : <span className="text-faint">No mobile</span>)}
                      </p>
                    </div>
                    <label className="col-span-2 md:col-span-1">
                      <span className="mb-1 block text-[0.72rem] text-muted md:sr-only">Father’s name (on jersey)</span>
                      <input className={`${input} uppercase tracking-wide`} value={p.name} disabled={!canEdit} placeholder="Father’s name" onChange={(e) => edit(p.reg, "name", e.target.value)} />
                    </label>
                    <label>
                      <span className="mb-1 block text-[0.72rem] text-muted md:sr-only">Number</span>
                      <input className={input} inputMode="numeric" value={p.number} disabled={!canEdit} placeholder="No." onChange={(e) => edit(p.reg, "number", e.target.value)} />
                    </label>
                    {(["tshirt", "sleeves", "lower"] as const).map((k) => (
                      <label key={k}>
                        <span className="mb-1 block text-[0.72rem] text-muted md:sr-only">{k === "tshirt" ? "T-shirt" : k === "sleeves" ? "Sleeves" : "Lower"}</span>
                        <select className={input} value={p[k]} disabled={!canEdit} onChange={(e) => edit(p.reg, k, e.target.value)}>
                          {k !== "sleeves" && <option value="">Choose</option>}
                          {(k === "sleeves" ? SLEEVES : KIT_SIZES).map((s) => <option key={s} value={s}>{k === "sleeves" ? s : sizeLabel(s, k === "lower")}</option>)}
                        </select>
                      </label>
                    ))}
                  </div>
                  {(p.problems.length > 0 || st) && (
                    <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[0.78rem]">
                      {p.problems.map((x) => <span key={x} className="font-medium text-red-deep">{bad ? "● " : ""}{x}</span>)}
                      {(p.form.tshirt || p.form.lower) && <span className="text-faint">Form: T-shirt {p.form.tshirt ?? "–"}, lower {p.form.lower ?? "–"}</span>}
                      {st === "saving" ? <span className="text-faint">Saving…</span> : st === "saved" ? <span className="text-up">Saved</span> : st ? <span className="font-medium text-red-deep">{st}</span> : null}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="mt-6 rounded-[12px] border border-line bg-tile p-3 sm:p-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="max-w-2xl">
                <h3 className="font-display text-lg uppercase">Extra kits</h3>
                <p className="mt-0.5 text-[0.85rem] text-muted">Want more sets than your squad’s, for family, support staff or spares? Add an entry for each. Name and number are optional; leave a size blank if that piece isn’t needed.</p>
              </div>
              <p className="text-sm text-muted">{exQty ? <><b className="text-ink">{exQty}</b> extra set{exQty === 1 ? "" : "s"}</> : "None added"}</p>
            </div>
            {exChecked.length > 0 && (
              <>
                <div className="mt-3 hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1.3fr)_64px_96px_84px_96px_64px_32px] gap-2 border-b border-line pb-2 font-mono text-[0.7rem] uppercase tracking-wide text-faint md:grid">
                  <span>For</span><span>Name on jersey</span><span>No.</span><span>T-shirt</span><span>Sleeves</span><span>Lower</span><span>Qty</span><span />
                </div>
                <ul className="divide-y divide-line">
                  {exChecked.map((e) => (
                    <li key={e.id} className="py-2.5">
                      <div className="grid grid-cols-2 gap-2 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.3fr)_64px_96px_84px_96px_64px_32px] md:items-center">
                        <label className="col-span-2 md:col-span-1">
                          <span className="mb-1 block text-[0.72rem] text-muted md:sr-only">For (who)</span>
                          <input className={input} value={e.for} disabled={!canEdit} placeholder="e.g. Owner’s son, coach" onChange={(ev) => editExtra(e.id, "for", ev.target.value)} />
                        </label>
                        <label className="col-span-2 md:col-span-1">
                          <span className="mb-1 block text-[0.72rem] text-muted md:sr-only">Name on jersey</span>
                          <input className={`${input} uppercase tracking-wide`} value={e.name} disabled={!canEdit} placeholder="Optional" onChange={(ev) => editExtra(e.id, "name", ev.target.value)} />
                        </label>
                        <label>
                          <span className="mb-1 block text-[0.72rem] text-muted md:sr-only">Number</span>
                          <input className={input} inputMode="numeric" value={e.number} disabled={!canEdit} placeholder="No." onChange={(ev) => editExtra(e.id, "number", ev.target.value)} />
                        </label>
                        {(["tshirt", "sleeves", "lower"] as const).map((k) => (
                          <label key={k}>
                            <span className="mb-1 block text-[0.72rem] text-muted md:sr-only">{k === "tshirt" ? "T-shirt" : k === "sleeves" ? "Sleeves" : "Lower"}</span>
                            <select className={input} value={e[k]} disabled={!canEdit} onChange={(ev) => editExtra(e.id, k, ev.target.value)}>
                              {k !== "sleeves" && <option value="">Not needed</option>}
                              {(k === "sleeves" ? SLEEVES : KIT_SIZES).map((s) => <option key={s} value={s}>{k === "sleeves" ? s : sizeLabel(s, k === "lower")}</option>)}
                            </select>
                          </label>
                        ))}
                        <label>
                          <span className="mb-1 block text-[0.72rem] text-muted md:sr-only">Quantity</span>
                          <select className={input} value={e.qty} disabled={!canEdit} onChange={(ev) => editExtra(e.id, "qty", ev.target.value)}>
                            {Array.from({ length: MAX_QTY }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                          </select>
                        </label>
                        {canEdit && (
                          <button type="button" aria-label="Remove this extra kit" title="Remove" onClick={() => saveExtras(exLatest.current.filter((x) => x.id !== e.id), true)} className="h-10 rounded-[8px] text-lg text-muted hover:text-red-deep">×</button>
                        )}
                      </div>
                      {e.problems.length > 0 && <p className="mt-1 flex flex-wrap gap-x-3 text-[0.78rem] font-medium text-red-deep">{e.problems.map((x) => <span key={x}>● {x}</span>)}</p>}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {canEdit && (
                <button type="button" disabled={extras.length >= MAX_EXTRAS} onClick={() => saveExtras([...exLatest.current, { id: newId(), for: "", name: "", number: "", tshirt: "", sleeves: "Half", lower: "", qty: 1 }], true)}
                  className="h-10 rounded-full border border-line bg-white px-4 text-sm font-semibold hover:border-ink disabled:opacity-50">
                  + Add an extra kit
                </button>
              )}
              {exState === "saving" ? <span className="text-[0.8rem] text-faint">Saving…</span> : exState === "saved" ? <span className="text-[0.8rem] text-up">Saved</span> : exState ? <span className="text-[0.8rem] font-medium text-red-deep">{exState}</span> : null}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {canEdit && (
              <button type="button" disabled={pending} onClick={() => start(async () => { setMsg(null); const r = await submitKit(team); if (r.error) setMsg(r.error); else { setSubmittedAt(r.at ?? null); setMsg("Submitted to the League. You can still make changes until the League closes the list."); } })}
                className="h-11 rounded-full bg-red-deep px-5 text-sm font-semibold text-white disabled:opacity-60">
                {submittedAt ? "Submit again" : "Submit to the League"}
              </button>
            )}
            <button type="button" onClick={() => csv([HEAD, ...rows.map((p) => line(team, p)), ...extras.map((e) => xline(team, e))], `${team} - team kit.csv`)} className="h-11 rounded-full border border-line px-5 text-sm font-semibold hover:border-ink">Download (Excel)</button>
            <span className="text-[0.8rem] text-muted">{toFix ? `${toFix} to fix before you submit.` : "All rows ready."}</span>
          </div>
          {msg && <p className="mt-2 text-sm font-medium">{msg}</p>}
        </section>
      )}

      <section className="rounded-[16px] border border-line bg-surface p-4 sm:p-6">
        <p className="label-mono">Step 2 · check the fit</p>
        <h2 className="mt-1 font-display text-2xl uppercase">Size chart</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">From the kit maker. All measurements are in inches, with the garment laid flat: chest is across the front, armpit to armpit.</p>
        <div className="mt-4 grid gap-5 lg:grid-cols-2">
          <Chart title="T-shirt" rows={TSHIRT} />
          <Chart title="Lower" rows={LOWER} />
        </div>
        <div className="mt-4 min-w-0">
          <h4 className="font-display text-base uppercase tracking-wide">Letter size to chart size</h4>
          <div className="mt-2 overflow-x-auto rounded-[10px] border border-line">
            <table className="w-full text-center text-[0.8rem] tabular-nums">
              <tbody>
                <tr className="bg-wash"><th className="px-2 py-1.5 text-left font-mono text-[0.7rem] uppercase">Letter</th>{SIZE_LETTERS.map(([l]) => <th key={l} className="px-1.5 py-1.5 font-mono text-[0.75rem]">{l}</th>)}</tr>
                <tr className="border-t border-line"><td className="px-2 py-1.5 text-left font-medium">T-shirt</td>{SIZE_LETTERS.map(([l, n]) => <td key={l} className="px-1.5 py-1.5">{n}</td>)}</tr>
                <tr className="border-t border-line"><td className="px-2 py-1.5 text-left font-medium">Lower (waist)</td>{SIZE_LETTERS.map(([l]) => <td key={l} className="px-1.5 py-1.5">{LOWER_SIZE_LETTERS.find(([x]) => x === l || (l === "XXL" && x === "2XL"))?.[1] ?? "–"}</td>)}</tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 rounded-[10px] bg-tile px-3.5 py-2.5 text-[0.85rem]">T-shirts: also XS = 34 and S = 36. Lowers go by waist: M = 30 up to 4XL = 40. The maker&rsquo;s measurements above run to 44; sizes 46 to 54 follow the same steps. Between two sizes? Take the larger one.</p>
        </div>
      </section>

      <section className="rounded-[16px] border border-line bg-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label-mono">All twelve franchises</p>
            <h2 className="mt-1 font-display text-2xl uppercase">League kit list</h2>
            <p className="mt-1 text-sm text-muted">Each franchise’s progress, and the sizes across the league (extra kits included).</p>
          </div>
          <p className="font-display text-4xl leading-none tabular-nums">{leagueDone} <span className="text-base text-muted">of {leagueAll} ready</span></p>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-wash font-mono text-[0.7rem] uppercase tracking-wide"><tr><th className="px-3 py-2 text-left">Franchise</th><th className="px-3 py-2 text-left">Ready</th><th className="px-3 py-2 text-right">Players</th><th className="px-3 py-2 text-right">Extra kits</th><th className="px-3 py-2 text-left">Status</th></tr></thead>
            <tbody>
              {league.teams.map((t) => (
                <tr key={t.team} className="border-t border-line even:bg-[#f6f9fe]">
                  <td className="px-3 py-2 font-medium">{t.team}</td>
                  <td className="px-3 py-2"><div className="h-2 w-28 overflow-hidden rounded-full bg-wash sm:w-48"><div className="h-full bg-up" style={{ width: `${t.total ? (t.ready / t.total) * 100 : 0}%` }} /></div></td>
                  <td className="px-3 py-2 text-right tabular-nums">{t.ready} / {t.total}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{t.extras || "–"}</td>
                  <td className="px-3 py-2">{t.submittedAt ? <span className="rounded-full bg-[#e3f1e8] px-2 py-0.5 font-mono text-[0.7rem] text-up">Submitted</span> : <span className="rounded-full bg-[#fbf3df] px-2 py-0.5 font-mono text-[0.7rem] text-gold">Not submitted</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h4 className="mt-6 font-display text-base uppercase tracking-wide">Sizes across the league</h4>
        <div className="mt-2 overflow-x-auto rounded-[10px] border border-line">
          <table className="w-full text-center text-[0.8rem] tabular-nums">
            <thead className="bg-wash"><tr><th className="px-2 py-1.5 text-left font-mono text-[0.7rem] uppercase">Size</th>{KIT_SIZES.map((s) => <th key={s} className="px-1.5 py-1.5 font-mono text-[0.75rem]">{s}</th>)}<th className="px-2 py-1.5 font-mono text-[0.75rem]">Total</th></tr></thead>
            <tbody>
              {(["tshirt", "lower"] as const).map((k) => (
                <tr key={k} className="border-t border-line"><td className="px-2 py-1.5 text-left font-medium">{k === "tshirt" ? "T-shirt" : "Lower"}</td>{totals(k).map((n, i) => <td key={i} className="px-1.5 py-1.5">{n || "–"}</td>)}<td className="px-2 py-1.5 font-semibold">{totals(k).reduce((a, b) => a + b, 0)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        {league.rows && (
          <button type="button" onClick={() => csv([HEAD, ...league.rows!.map((p) => line(p.team, p)), ...(league.extras ?? []).map((e) => xline(e.team, e))], "SLL-2 team kit - all franchises.csv")} className="mt-4 h-11 rounded-full border border-line px-5 text-sm font-semibold hover:border-ink">
            Download the full list for the kit maker (Excel)
          </button>
        )}
      </section>
    </div>
  );
}

// The submit-by deadline, highlighted at the top of the page (Nikhil, 21 Dec 2026). Red until submitted, green after.
function KitDeadline({ submittedAt }: { submittedAt: string | null }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  const left = now === null ? null : new Date(KIT_DEADLINE).getTime() - now;
  const h = left !== null && left > 0 ? Math.floor(left / 3_600_000) : 0;
  const m = left !== null && left > 0 ? Math.floor((left % 3_600_000) / 60_000) : 0;
  const done = !!submittedAt;
  return (
    <section role="status" className={`rounded-[16px] border-2 p-4 sm:p-5 ${done ? "border-up bg-[#e3f1e8]" : "border-[#c9251d] bg-[#fdecea]"}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={`label-mono ${done ? "text-up" : "text-[#c9251d]"}`}>Deadline</p>
          <p className="mt-1 font-display text-xl uppercase sm:text-2xl">Submit your kit list by {KIT_DEADLINE_TEXT}</p>
          <p className="mt-1 text-sm text-muted">
            {done ? "Your list is submitted. You can still correct it until the deadline." : "Check every player’s father’s name, number and sizes below, then press Submit to the League."}
          </p>
        </div>
        {left !== null && (
          <p className={`rounded-full px-4 py-2 font-mono text-sm font-bold text-white ${done ? "bg-up" : "bg-[#c9251d]"}`}>
            {left > 0 ? `${h} h ${m} min left` : "Deadline passed"}
          </p>
        )}
      </div>
    </section>
  );
}
