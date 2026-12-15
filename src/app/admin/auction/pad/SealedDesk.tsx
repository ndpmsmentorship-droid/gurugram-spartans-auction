"use client";

import { useState } from "react";
import type { BoardData } from "@/lib/auction/board-data";
import { SEALED_MAX, SEALED_SECONDS, revealEnds, sealedMin, type SealedPublic } from "@/lib/auction/sealed-rules";
import { inr } from "@/lib/auction/rules";
import Crest from "@/app/auction/screen/Crest";
import { useClock } from "@/app/auction/sealed/useSealed";
import { cancelSealed, drawSealed, extendSealed, paperFigure, revealSealed, sellSealed, startSealed } from "../sealed-actions";

// The auctioneer's desk for the secret tender (rule 12.3), over the pad: pick the teams still in, watch who has
// sealed (never how much), reveal on the big screen, record the draw if it's a tie, sell.
export default function SealedDesk({ board, tender, offset, onDone, onClose }: { board: BoardData; tender: SealedPublic | null; offset: number; onDone: () => void; onClose: () => void }) {
  const min = sealedMin(board.player?.auction_category);
  const [picked, setPicked] = useState<string[]>(board.lot.leading_team_id ? [board.lot.leading_team_id] : []);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [paper, setPaper] = useState<string | null>(null);
  const [slip, setSlip] = useState("");
  const now = useClock(!!tender, offset);

  const run = async (fn: () => Promise<{ error?: string }>, after?: () => void) => {
    setBusy(true);
    setErr(null);
    try {
      const r = await fn();
      if (r.error) setErr(r.error);
      else after?.();
    } catch {
      setErr("No connection. Try again.");
    }
    setBusy(false);
    onDone();
  };

  const secs = tender ? Math.max(0, Math.ceil((tender.endsAt - now) / 1000)) : 0;
  const sent = tender?.teams.filter((t) => t.in).length ?? 0;
  const showing = tender?.revealedAt != null && now < tender.revealedAt + revealEnds(tender.results?.length ?? 0);
  const canReveal = !!tender && sent > 0 && (sent === tender.teams.length || now > tender.endsAt + 2500);
  const main = "rounded-[12px] bg-[#2e7d50] px-6 py-3.5 text-lg font-semibold text-white disabled:opacity-35";
  const plain = "rounded-[12px] border border-line2 bg-white px-5 py-3.5 text-base font-medium disabled:opacity-35";

  return (
    <div className="fixed inset-0 z-[120] grid place-items-center overflow-y-auto bg-[#0b1630]/80 p-4">
      <div role="dialog" aria-modal="true" aria-label="Secret tender" className="w-full max-w-[860px] rounded-[18px] bg-[#fff8ec] p-6 text-ink">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-[1.7rem] font-bold uppercase leading-none">Secret tender: {tender?.player ?? board.player?.full_name}</h2>
            <p className="mt-2 text-base text-muted">
              {!tender
                ? `Tap every team still willing to pay ${inr(min)}. They get ${SEALED_SECONDS} seconds on their phones for one figure, up to ${inr(SEALED_MAX)}.`
                : !tender.results
                  ? "You see who has sent a figure, not the figure."
                  : showing
                    ? "The big screen is opening the figures."
                    : tender.winner
                      ? "Announce the winner, then record the sale."
                      : "Draw the chit in front of the teams, then tap the team that was drawn."}
            </p>
          </div>
          {tender && !tender.results && <p className={`rounded-[12px] px-4 py-2 font-display text-[2.2rem] font-bold leading-none tabular-nums text-white ${secs <= 10 ? "bg-[#bc2423]" : "bg-[#0b1630]"}`}>{secs}</p>}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {(tender ? tender.teams : board.teams).map((t) => {
            const team = board.teams.find((x) => x.id === t.id);
            const left = team ? team.purse_total - team.spent : 0;
            const short = !tender && left < min;
            const on = tender ? tender.teams.find((x) => x.id === t.id)!.in : picked.includes(t.id);
            const r = showing ? undefined : tender?.results?.find((x) => x.team.id === t.id);
            const draw = !!tender && !showing && !tender.winner && tender.tied.some((x) => x.id === t.id);
            const win = !showing && tender?.winner?.team.id === t.id;
            const canPaper = !!tender && !tender.results && !on;
            return (
              <button
                key={t.id}
                type="button"
                disabled={busy || short || (!!tender && !draw && !canPaper)}
                aria-pressed={tender ? undefined : on}
                onClick={() => {
                  if (draw) {
                    if (confirm(`${t.name} won the draw?`)) void run(() => drawSealed(t.id));
                  } else if (canPaper) {
                    setPaper(t.id);
                    setSlip("");
                  } else setPicked((p) => (p.includes(t.id) ? p.filter((x) => x !== t.id) : [...p, t.id]));
                }}
                className="flex items-center gap-3 rounded-[12px] border-2 bg-white p-3 text-left"
                style={{ borderColor: win || on ? "#2e7d50" : draw ? "#c8962b" : "var(--line)", background: win || (on && !tender?.results) ? "#e3f3ea" : "#fff", opacity: short ? 0.4 : 1 }}
              >
                <Crest name={t.name} logo={team?.logo ?? null} size="44px" />
                <span className="min-w-0">
                  <span className="block text-[0.95rem] font-semibold leading-tight">{t.name}</span>
                  <span className="mt-0.5 block text-sm tabular-nums text-muted">
                    {r ? `${inr(r.amount)}${r.paper ? " (slip)" : ""}` : !tender ? `${inr(left)} left` : on ? "✓ Sealed" : tender.results ? "No figure" : "Waiting"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {paper && tender && !tender.results && (
          <form
            className="mt-4 flex flex-wrap items-end gap-3 rounded-[12px] border border-line2 bg-white p-4"
            onSubmit={(e) => {
              e.preventDefault();
              const name = tender.teams.find((x) => x.id === paper)?.name;
              if (confirm(`Lock ${inr(Number(slip))} for ${name}?`)) void run(() => paperFigure(paper, Number(slip)), () => setPaper(null));
            }}
          >
            <label className="text-sm font-medium">
              Paper slip from {tender.teams.find((x) => x.id === paper)?.name}
              <input autoFocus inputMode="numeric" value={slip ? Number(slip).toLocaleString("en-IN") : ""} onChange={(e) => setSlip(e.target.value.replace(/\D/g, "").slice(0, 7))} placeholder="Figure in ₹" className="mt-1 block w-52 rounded-[8px] border border-line2 px-3 py-2.5 text-lg tabular-nums" />
            </label>
            <button disabled={busy || !slip} className="rounded-[10px] bg-ink px-5 py-3 text-base font-medium text-white disabled:opacity-35">Lock the slip</button>
            <button type="button" onClick={() => setPaper(null)} className="px-3 py-3 text-base underline">Close</button>
          </form>
        )}

        {err && <p role="alert" className="mt-4 rounded-[10px] bg-[#fbe4e2] px-4 py-3 text-base font-medium text-[#8e1a16]">{err}</p>}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {!tender ? (
            <>
              <button type="button" disabled={busy || picked.length < 2} onClick={() => run(() => startSealed(picked))} className={main}>
                Start: {picked.length} team{picked.length === 1 ? "" : "s"}
              </button>
              <button type="button" onClick={onClose} className={plain}>Back to bidding</button>
              {picked.length < 2 && <p className="text-sm text-muted">If only one team is left, go back and press SOLD: it gets him at the cap.</p>}
            </>
          ) : !tender.results ? (
            <>
              <button type="button" disabled={busy || !canReveal} onClick={() => run(revealSealed)} className={main}>Reveal on the big screen</button>
              <button type="button" disabled={busy} onClick={() => run(() => extendSealed(30))} className={plain}>+30 seconds</button>
              <p className="text-sm text-muted">Phone not working? Tap the team to enter its paper slip.</p>
            </>
          ) : tender.winner ? (
            <button type="button" disabled={busy || showing} onClick={() => run(sellSealed, onClose)} className={main}>
              {showing ? "Opening…" : `Sold to ${tender.winner.team.name}, ${inr(tender.winner.amount)}`}
            </button>
          ) : null}
          {tender && !showing && (
            <button
              type="button"
              disabled={busy}
              onClick={() => confirm("Cancel this tender? Every figure is thrown away and bidding returns to the cap.") && run(cancelSealed, onClose)}
              className="ml-auto px-3 py-3 text-base text-[#8e1a16] underline disabled:opacity-35"
            >
              Cancel tender
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
