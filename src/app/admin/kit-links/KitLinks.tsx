"use client";

import { useMemo, useState } from "react";
import { clearSent, markSent } from "./actions";

export type LinkRow = { reg: string; player: string; team: string; how: string; sizes: string; wa: string | null; ok: string | null; sent: { at: string; by: string } | null };
type Show = "todo" | "waiting" | "ok" | "all";
const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default function KitLinks({ rows: rows0, teams }: { rows: LinkRow[]; teams: string[] }) {
  const [rows, setRows] = useState(rows0);
  const [team, setTeam] = useState(teams[0] ?? "");
  const [show, setShow] = useState<Show>("todo");
  const [err, setErr] = useState<string | null>(null);

  const state = (r: LinkRow): Exclude<Show, "all"> => (r.ok ? "ok" : r.sent ? "waiting" : "todo");
  const inTeam = useMemo(() => rows.filter((r) => !team || r.team === team), [rows, team]);
  const list = inTeam.filter((r) => show === "all" || state(r) === show);
  const count = (s: Exclude<Show, "all">, rs = rows) => rs.filter((r) => state(r) === s).length;
  const sentToday = rows.filter((r) => r.sent && new Date(r.sent.at).toDateString() === new Date().toDateString()).length;

  function send(r: LinkRow) {
    if (!r.wa) return;
    window.open(r.wa, "_blank", "noopener");
    if (r.sent) return;
    const at = new Date().toISOString();
    setRows((rs) => rs.map((x) => (x.reg === r.reg ? { ...x, sent: { at, by: "you" } } : x)));
    markSent(r.reg).then((res) => res.error && setErr(`${r.player}: not recorded (${res.error})`)).catch(() => setErr(`${r.player}: not recorded, check the connection`));
  }
  function undo(r: LinkRow) {
    setRows((rs) => rs.map((x) => (x.reg === r.reg ? { ...x, sent: null } : x)));
    clearSent(r.reg).then((res) => res.error && setErr(res.error));
  }

  const tab = (s: Show, label: string, n: number) => (
    <button key={s} type="button" onClick={() => setShow(s)} className={`rounded-full border px-3 py-1.5 text-sm ${show === s ? "border-ink bg-ink text-white" : "border-line hover:border-ink"}`}>{label} <span className="tabular-nums opacity-70">{n}</span></button>
  );

  return (
    <div>
      <p className="eyebrow">Admin</p>
      <h1 className="text-3xl font-bold">Kit links on WhatsApp</h1>
      <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
        Tap <b>WhatsApp</b>: your WhatsApp opens with the message and the player&rsquo;s own link ready; press send there. The player opens the
        link, checks their sizes and taps OK. A sent player moves to &ldquo;Sent, waiting&rdquo;, so nobody messages them twice.
      </p>
      <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
        To keep WhatsApp from blocking the number: one team at a time, a few minutes between teams, and no more than about 40 to 50 a day from one phone. Sent today: <b className="tabular-nums">{sentToday}</b>.
      </p>

      <div className="mt-5 grid grid-cols-3 gap-3 text-center sm:max-w-md">
        <div className="rounded-lg border border-border p-3"><p className="text-2xl font-bold tabular-nums">{count("todo")}</p><p className="text-xs text-muted-foreground">To send</p></div>
        <div className="rounded-lg border border-border p-3"><p className="text-2xl font-bold tabular-nums">{count("waiting")}</p><p className="text-xs text-muted-foreground">Sent, waiting</p></div>
        <div className="rounded-lg border border-border p-3"><p className="text-2xl font-bold tabular-nums text-green-700">{count("ok")}</p><p className="text-xs text-muted-foreground">Player OK&rsquo;d</p></div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {teams.map((t) => {
          const left = count("todo", rows.filter((r) => r.team === t));
          return <button key={t} type="button" onClick={() => setTeam(t)} className={`rounded-full border px-3 py-1.5 text-sm ${team === t ? "border-primary bg-primary text-white" : "border-border hover:border-primary"}`}>{t}{left ? <span className="ml-1 tabular-nums opacity-70">({left})</span> : " ✓"}</button>;
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {tab("todo", "To send", count("todo", inTeam))}{tab("waiting", "Sent, waiting", count("waiting", inTeam))}{tab("ok", "OK’d", count("ok", inTeam))}{tab("all", "All", inTeam.length)}
      </div>
      {err && <p className="mt-3 text-sm font-medium text-red-700">{err}</p>}

      <ul className="mt-4 divide-y divide-border rounded-lg border border-border">
        {list.length === 0 && <li className="p-4 text-sm text-muted-foreground">Nobody here.</li>}
        {list.map((r) => (
          <li key={r.reg} className="flex flex-wrap items-center gap-3 p-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{r.player}</p>
              <p className="text-xs text-muted-foreground">{r.team} · T-shirt, sleeves, lower: {r.sizes}</p>
              <p className="mt-0.5 text-xs">
                {r.ok ? <span className="text-green-700">OK&rsquo;d by the player {when(r.ok)}</span>
                  : r.sent ? <span className="text-amber-700">Sent {when(r.sent.at)} by {r.sent.by} · <button type="button" onClick={() => undo(r)} className="underline">not sent? undo</button></span>
                  : <span className="text-muted-foreground">Not sent yet</span>}
              </p>
            </div>
            {r.wa ? (
              <button type="button" onClick={() => send(r)} className={`rounded-full px-4 py-2 text-sm font-semibold text-white ${r.sent || r.ok ? "bg-[#25D366]/60" : "bg-[#25D366]"}`}>
                {r.sent || r.ok ? "WhatsApp again" : "WhatsApp"}
              </button>
            ) : <span className="text-sm text-muted-foreground">No mobile on file</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
