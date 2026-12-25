"use client";

import { useState, useTransition } from "react";
import TeamCrest from "@/app/TeamCrest";
import { cleanName, fitWarning, KIT_SIZES, SLEEVES, sizeOption } from "@/lib/kit-rules";
import SizeGuide from "@/app/kit/SizeGuide";
import { confirmKit } from "./actions";

type Sizes = { name: string; tshirt: string; sleeves: string; lower: string };
const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export default function PlayerKit(props: { reg: string; tok: string; team: string; logo: string | null; player: string; number: string; sizes: Sizes; ok: string | null }) {
  const [s, setS] = useState<Sizes>(props.sizes);
  const [ok, setOk] = useState(props.ok);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof Sizes, v: string) => { setS((x) => ({ ...x, [k]: v })); setOk(null); };
  const sel = "h-12 w-full rounded-[10px] border border-line bg-white px-3 text-base";

  return (
    <main className="mx-auto max-w-[520px] px-4 py-8">
      <div className="flex items-center gap-3">
        <TeamCrest name={props.team} logoUrl={props.logo} size={52} />
        <div className="min-w-0">
          <p className="label-mono">SLL Season 2 · team kit</p>
          <h1 className="text-[1.7rem] leading-tight">{props.player}</h1>
          <p className="text-sm text-muted">{props.team}</p>
        </div>
      </div>

      <section className="mt-6 rounded-[16px] border border-line bg-surface p-4 sm:p-5">
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <label className="min-w-0">
            <span className="mb-1 block text-sm font-medium">Name on your jersey (your father’s name)</span>
            <input className={`${sel} uppercase tracking-wide`} value={s.name} maxLength={24} autoComplete="off" placeholder="Father’s name" onChange={(e) => set("name", cleanName(e.target.value))} />
          </label>
          <div className="text-right">
            <p className="text-[0.75rem] text-muted">Number</p>
            <p className="mt-2 font-display text-xl tabular-nums">{props.number || "–"}</p>
          </div>
        </div>
        <p className="mt-2 text-[0.8rem] text-muted">You can correct the name here. Number wrong? Tell your franchise owner.</p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <label className="col-span-2 sm:col-span-1">
            <span className="mb-1 block text-sm font-medium">T-shirt size</span>
            <select className={sel} value={s.tshirt} onChange={(e) => set("tshirt", e.target.value)}>
              <option value="">Choose</option>
              {KIT_SIZES.map((x) => <option key={x} value={x}>{sizeOption(x, "tshirt")}</option>)}
            </select>
          </label>
          <label className="col-span-2 sm:col-span-1">
            <span className="mb-1 block text-sm font-medium">Sleeves</span>
            <select className={sel} value={s.sleeves} onChange={(e) => set("sleeves", e.target.value)}>
              {SLEEVES.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </label>
          <label className="col-span-2">
            <span className="mb-1 block text-sm font-medium">Lower size</span>
            <select className={sel} value={s.lower} onChange={(e) => set("lower", e.target.value)}>
              <option value="">Choose</option>
              {KIT_SIZES.map((x) => <option key={x} value={x}>{sizeOption(x, "lower")}</option>)}
            </select>
          </label>
        </div>
        {fitWarning(s.tshirt, s.lower) && <p role="alert" className="mt-3 rounded-[10px] bg-[#fbf3df] px-3 py-2 text-[0.85rem] font-medium text-gold">⚠ {fitWarning(s.tshirt, s.lower)}</p>}
        <details className="mt-3 rounded-[12px] border border-line p-3" open={!!fitWarning(s.tshirt, s.lower)}>
          <summary className="cursor-pointer text-sm font-semibold">Not sure of your size? Open the size guide</summary>
          <div className="mt-3"><SizeGuide compact /></div>
        </details>

        {ok ? (
          <p role="status" className="mt-5 rounded-[12px] bg-[#e3f1e8] px-4 py-3 text-center font-semibold text-up">Thank you! We’ve recorded your kit details ({when(ok)}).</p>
        ) : (
          <button
            type="button" disabled={pending}
            onClick={() => start(async () => {
              setErr(null);
              const r = await confirmKit(props.reg, props.tok, s).catch(() => ({ error: "Not saved: check your connection and try again." }) as { error: string; at?: string });
              if (r.error) setErr(r.error); else if (r.at) setOk(r.at);
            })}
            className="mt-5 h-12 w-full rounded-full bg-ink text-base font-semibold text-white disabled:opacity-60"
          >
            {pending ? "Saving…" : "OK, these are right"}
          </button>
        )}
        {err && <p className="mt-2 text-center text-sm font-medium text-red-deep">{err}</p>}
        {ok && <p className="mt-2 text-center text-[0.8rem] text-muted">Change anything above if you need to, then press OK again.</p>}
      </section>
    </main>
  );
}
