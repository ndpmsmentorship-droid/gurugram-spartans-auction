"use client";

import { useState } from "react";
import { useClock, useSealed } from "@/app/auction/sealed/useSealed";
import { figureError, inWords, revealEnds } from "@/lib/auction/sealed-rules";
import { inr } from "@/lib/auction/rules";

// The owner's side of the secret tender (rule 12.3): when the auctioneer puts this franchise in the sealed round,
// this covers the portal on every phone signed in with its login. One figure, checked twice, then locked.
export default function SealedBid({ url = "/spartansscout/api/owner-sealed" }: { url?: string }) {
  const { data, offset, offline, refresh } = useSealed(url);
  const t = data?.tender ?? null;
  const now = useClock(!!t, offset);
  const [digits, setDigits] = useState("");
  const [check, setCheck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // a new tender starts with an empty box
  const [forId, setForId] = useState<string | null>(null);
  if ((t?.id ?? null) !== forId) {
    setForId(t?.id ?? null);
    setDigits("");
    setCheck(false);
    setErr(null);
  }
  if (!t || !now) return null;

  const left = data?.left ?? 0;
  const mine = data?.mine ?? null;
  const myTeam = t.teams.find((x) => x.id === data?.me)?.name;
  const amount = Number(digits) || 0;
  const secs = Math.max(0, Math.ceil((t.endsAt - now) / 1000));
  const max = Math.min(t.max, left);
  const places = Math.max(0, 18 - (data?.size ?? 0) - 1);
  const shown = t.status === "revealed" && t.revealedAt != null && now >= t.revealedAt + revealEnds(t.results?.length ?? 0);

  const send = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: t.id, amount }) });
      const j = (await r.json()) as { error?: string };
      if (j.error) {
        setErr(j.error);
        setCheck(false);
      }
    } catch {
      setErr("No connection. Try again, or tell the auctioneer.");
      setCheck(false);
    }
    setBusy(false);
    refresh();
  };

  const next = () => {
    const why = figureError(amount, t.min, t.max, left);
    setErr(why);
    if (!why) setCheck(true);
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Sealed final figure" className="fixed inset-0 z-[200] overflow-y-auto bg-[#0b1630] text-white">
      <div className="mx-auto flex min-h-full w-full max-w-[480px] flex-col px-5 pb-8 pt-6">
        {myTeam && (
          <p className="mb-4 rounded-[12px] bg-white/10 px-4 py-2.5 text-sm text-white/75">
            Your team <span className="ml-1.5 font-display text-[1.15rem] font-bold uppercase text-white">{myTeam}</span>
          </p>
        )}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-[#ff8a80]">Sealed final figure</p>
            <h2 className="mt-1 font-display text-[1.75rem] font-bold uppercase leading-[1.05]">{t.player}</h2>
            <p className="mt-1 text-sm text-white/75">{t.teams.length} teams are still in</p>
          </div>
          {t.status === "open" && mine == null && (
            <p className={`shrink-0 rounded-[12px] px-3 py-2 text-center font-display text-[2rem] font-bold leading-none tabular-nums ${secs <= 10 ? "bg-[#bc2423]" : "bg-white/10"}`} aria-label={`${secs} seconds left`}>
              {secs}
              <span className="block pt-1 font-mono text-[0.6rem] font-medium uppercase tracking-[0.16em] text-white/75">seconds</span>
            </p>
          )}
        </div>

        {t.status === "revealed" ? (
          <Outcome shown={shown} t={t} me={data?.me ?? ""} />
        ) : mine != null ? (
          <div className="my-auto py-10 text-center">
            <p className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#2e7d50] text-3xl" aria-hidden>✓</p>
            <p className="mt-5 text-base text-white/80">Your team&rsquo;s figure is locked</p>
            <p className="mt-1 font-display text-[3rem] font-bold leading-none tabular-nums">{inr(mine)}</p>
            <p className="mt-5 text-base text-white/80">
              {t.teams.filter((x) => x.in).length} of {t.teams.length} teams have sent theirs. Watch the big screen.
            </p>
          </div>
        ) : secs === 0 && !busy ? (
          <div className="my-auto py-10 text-center">
            <p className="font-display text-[2rem] font-bold uppercase leading-tight">Time is up</p>
            <p className="mt-3 text-base text-white/80">Your team hasn&rsquo;t sent a figure. Tell the auctioneer now: you can hand over a paper slip or ask for more time.</p>
          </div>
        ) : check ? (
          <div className="my-auto py-8 text-center">
            <p className="text-base text-white/80">Is this your final figure?</p>
            <p className="mt-2 font-display text-[3.4rem] font-bold leading-none tabular-nums">{inr(amount)}</p>
            <p className="mt-2 text-base text-white/80">{inWords(amount)}</p>
            <p className="mt-5 text-sm text-white/75">You pay this if you win. It can&rsquo;t be changed once sent.</p>
            <button type="button" onClick={send} disabled={busy} className="mt-6 w-full rounded-[14px] bg-[#2e7d50] px-5 py-4 text-lg font-semibold disabled:opacity-60">
              {busy ? "Sending…" : "Yes, lock it"}
            </button>
            <button type="button" onClick={() => setCheck(false)} disabled={busy} className="mt-3 w-full rounded-[14px] border border-white/30 px-5 py-3.5 text-base">
              Change it
            </button>
          </div>
        ) : (
          <form
            className="mt-7"
            onSubmit={(e) => {
              e.preventDefault();
              next();
            }}
          >
            <label htmlFor="sealed-figure" className="text-base font-medium">
              Your team&rsquo;s figure
            </label>
            <div className="mt-2 flex items-center rounded-[14px] bg-white px-4 text-[#0b1630] focus-within:ring-4 focus-within:ring-[#e8352b]/60">
              <span className="font-display text-[2.2rem] font-bold">₹</span>
              <input
                id="sealed-figure"
                inputMode="numeric"
                autoComplete="off"
                autoFocus
                value={digits ? amount.toLocaleString("en-IN") : ""}
                onChange={(e) => {
                  setDigits(e.target.value.replace(/\D/g, "").slice(0, 7));
                  setErr(null);
                }}
                placeholder={t.min.toLocaleString("en-IN")}
                className="w-full bg-transparent px-2 py-3 font-display text-[2.2rem] font-bold tabular-nums outline-none placeholder:text-[#0b1630]/25"
              />
            </div>
            <p className="mt-2 text-sm text-white/75">
              From {inr(t.min)} to {inr(max)}
            </p>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {[1000, 5000, 10000, 25000].map((s) => (
                <button key={s} type="button" onClick={() => setDigits(String(Math.min(max, Math.max(amount, t.min) + s)))} className="rounded-[10px] border border-white/25 py-2.5 text-sm font-medium tabular-nums">
                  +{s / 1000}K
                </button>
              ))}
            </div>
            <button type="submit" className="mt-5 w-full rounded-[14px] bg-[#e8352b] px-5 py-4 text-lg font-semibold">
              Submit your bid
            </button>
            <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-white/15 pt-4 text-sm">
              <dt className="text-white/75">Your purse left</dt>
              <dd className="text-right font-semibold tabular-nums">{inr(left)}</dd>
              <dt className="text-white/75">Left if you win at this figure</dt>
              <dd className="text-right font-semibold tabular-nums">{inr(left - Math.max(amount, t.min))}</dd>
              <dt className="text-white/75">Places still to fill after him</dt>
              <dd className="text-right font-semibold tabular-nums">{places}</dd>
            </dl>
          </form>
        )}

        {err && (
          <p role="alert" className="mt-4 rounded-[12px] bg-white px-4 py-3 text-base font-medium text-[#8e1a16]">
            {err}
          </p>
        )}
        {offline && (
          <p role="status" className="mt-4 rounded-[12px] border border-white/30 px-4 py-3 text-sm">
            Connection lost. Trying again…
          </p>
        )}
        <p className="mt-auto pt-8 text-center text-sm text-white/65">The highest figure wins. A tie goes to a lucky draw.</p>
      </div>
    </div>
  );
}

function Outcome({ shown, t, me }: { shown: boolean; t: NonNullable<ReturnType<typeof useSealed>["data"]>["tender"] & object; me: string }) {
  if (!shown)
    return (
      <div className="my-auto py-10 text-center">
        <p className="font-display text-[2.2rem] font-bold uppercase leading-tight">Look at the big screen</p>
        <p className="mt-3 text-base text-white/80">The figures are being opened.</p>
      </div>
    );
  const won = t.winner?.team.id === me;
  return (
    <div className="my-auto py-10 text-center">
      {t.winner ? (
        <>
          <p className="font-display text-[2.2rem] font-bold uppercase leading-tight">{won ? "He’s yours!" : `${t.winner.team.name} win`}</p>
          <p className="mt-2 font-display text-[3rem] font-bold leading-none tabular-nums">{inr(t.winner.amount)}</p>
          {t.drawn && <p className="mt-3 text-base text-white/80">Decided by lucky draw.</p>}
        </>
      ) : (
        <>
          <p className="font-display text-[2.2rem] font-bold uppercase leading-tight">It&rsquo;s a tie</p>
          <p className="mt-3 text-base text-white/80">{t.tied.map((x) => x.name).join(" and ")}. Lucky draw in the hall.</p>
        </>
      )}
    </div>
  );
}
