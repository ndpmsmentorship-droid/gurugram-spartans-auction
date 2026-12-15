"use client";

import { useEffect, useRef, useState } from "react";
import type { ScreenTeam } from "@/lib/auction/board-data";
import { REVEAL, revealEnds, type SealedPublic } from "@/lib/auction/sealed-rules";
import { inr } from "@/lib/auction/rules";
import { useClock, useSealed } from "@/app/auction/sealed/useSealed";
import Crest from "./Crest";

// The secret tender on the hall screen (rule 12.3). Open: which teams have sealed a figure, never the figure.
// Reveal: 3-2-1, then the envelopes open from the lowest to the highest, then the winner or the lucky draw.
// Everything is timed off the server's reveal moment, so a screen that reloads joins in at the right place.
export default function SealedStage({ teams }: { teams: ScreenTeam[] }) {
  const { data, offset } = useSealed("/spartansscout/auction/sealed");
  const t = data?.tender ?? null;
  const now = useClock(!!t, offset, 100);
  const sound = useSound();
  if (!t || !now) return null;
  return <Stage t={t} now={now} teams={teams} sound={sound} />;
}

function Stage({ t, now, teams, sound }: { t: SealedPublic; now: number; teams: ScreenTeam[]; sound: ReturnType<typeof useSound> }) {
  const since = t.revealedAt != null ? now - t.revealedAt : -1;
  const results = t.results ?? [];
  const counting = since >= 0 && since < REVEAL.countdown;
  const opened = since < REVEAL.countdown ? 0 : Math.min(results.length, Math.floor((since - REVEAL.countdown) / REVEAL.each) + 1);
  const done = since >= revealEnds(results.length);
  const secs = Math.max(0, Math.ceil((t.endsAt - now) / 1000));
  const count = t.teams.filter((x) => x.in).length;
  const order = t.results ? results.map((r) => r.team.id) : t.teams.map((x) => x.id);
  // teams that sent nothing stay on stage, after the others
  const cards = [...order, ...t.teams.map((x) => x.id).filter((id) => !order.includes(id))];

  // `play` never changes, so each sound fires once per step, not once per redraw
  const { play } = sound;
  useEffect(() => {
    if (counting) play.roll(REVEAL.countdown / 1000);
  }, [counting, play]);
  useEffect(() => {
    if (opened > 0 && !done) play.hit();
  }, [opened, done, play]);
  const won = done && !!t.winner;
  useEffect(() => {
    if (won) play.fanfare();
  }, [won, play]);

  const title = !t.results ? "Secret tender" : !done ? "Opening the figures" : t.winner ? (t.drawn ? "Lucky draw winner" : "Highest figure") : "It’s a tie";
  return (
    <div className="absolute inset-x-0 bottom-0 top-[4.9vw] z-20 flex flex-col items-center overflow-hidden px-[3vw] py-[1.8vw] text-center" style={{ background: "radial-gradient(90% 80% at 50% 35%, #27457f 0%, #14274e 50%, #0b1630 100%)" }}>
      <style>{`
        @keyframes ss-pop { 0% { transform: scale(.4); opacity: 0 } 60% { transform: scale(1.12) } 100% { transform: scale(1); opacity: 1 } }
        @keyframes ss-open { 0% { transform: rotateX(90deg); opacity: 0 } 100% { transform: none; opacity: 1 } }
        @keyframes ss-fall { 0% { transform: translateY(-10vh) rotate(0) } 100% { transform: translateY(105vh) rotate(720deg) } }
        .ss-pop { animation: ss-pop .5s cubic-bezier(.2,1.3,.4,1) both }
        .ss-open { animation: ss-open .45s ease-out both }
        .ss-fall { animation: ss-fall linear infinite }
        @media (prefers-reduced-motion: reduce) { .ss-pop, .ss-open { animation: none } .ss-fall { display: none } }
      `}</style>
      {won && <Confetti />}

      <p className="font-mono text-[1.1vw] font-semibold uppercase tracking-[0.3em] text-[#ff8a80]">{title}</p>
      <h1 className="mt-[0.5vw] font-display text-[4vw] font-bold uppercase leading-none">{t.player}</h1>
      <p className="mt-[0.7vw] text-[1.2vw] text-white/75">
        Bidding stopped at {inr(t.min)}. One sealed figure each, up to {inr(t.max)}. The highest wins.
      </p>

      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-[2vw]">
        {counting ? (
          <p key={Math.ceil((REVEAL.countdown - since) / 1000)} className="ss-pop font-display text-[20vw] font-bold leading-none">
            {Math.min(3, Math.ceil((REVEAL.countdown - since) / 1000))}
          </p>
        ) : (
          <div className="flex w-full flex-wrap items-stretch justify-center gap-[1.2vw]">
            {cards.map((id) => {
              const team = teams.find((x) => x.id === id);
              const at = results.findIndex((r) => r.team.id === id);
              const r = at >= 0 ? results[at] : undefined;
              const isOpen = !!r && at < opened;
              const isIn = t.teams.find((x) => x.id === id)?.in;
              const win = done && t.winner?.team.id === id;
              const tie = done && !t.winner && t.tied.some((x) => x.id === id);
              const faded = done && !win && !tie;
              return (
                <div
                  key={id}
                  className="flex flex-col items-center rounded-[1.1vw] border-[0.18vw] px-[1vw] py-[1.2vw] transition-all duration-500"
                  style={{
                    width: cards.length > 5 ? "14vw" : cards.length > 3 ? "16.5vw" : "21vw",
                    borderColor: win ? "#3fb27f" : tie ? "#E8B64C" : isIn && !t.results ? "rgba(63,178,127,.7)" : "rgba(255,255,255,.16)",
                    background: win ? "rgba(46,125,80,.5)" : tie ? "rgba(232,182,76,.2)" : "rgba(255,255,255,.06)",
                    opacity: faded ? 0.45 : 1,
                    transform: win ? "scale(1.08)" : undefined,
                  }}
                >
                  <Crest name={team?.name ?? ""} logo={team?.logo ?? null} size="6.5vw" ring={win ? "#3fb27f" : "#ffffff"} />
                  <p className="mt-[0.8vw] flex min-h-[2.9vw] items-center font-display text-[1.45vw] font-bold uppercase leading-[1]">{team?.name}</p>
                  <div className="mt-[0.7vw] flex h-[3.6vw] items-center justify-center">
                    {isOpen && r ? (
                      <p className="ss-open font-display text-[3vw] font-bold leading-none tabular-nums">{inr(r.amount)}</p>
                    ) : t.results && !r ? (
                      <p className="text-[1.1vw] text-white/65">No figure</p>
                    ) : isIn ? (
                      <p className="rounded-full bg-[#2e7d50] px-[1.2vw] py-[0.45vw] text-[1.2vw] font-semibold">✓ Sealed</p>
                    ) : (
                      <p className="text-[1.15vw] text-white/65">Deciding…</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex min-h-[5.5vw] items-center">
        {!t.results ? (
          <p className="flex items-baseline gap-[1.4vw] font-display text-[2.2vw] font-bold uppercase">
            <span>
              Sealed {count} of {t.teams.length}
            </span>
            {count < t.teams.length && <span className={`text-[4vw] leading-none tabular-nums ${secs <= 10 ? "text-[#ff8a80]" : ""}`}>{secs > 0 ? secs : "Time"}</span>}
          </p>
        ) : done && t.winner ? (
          <p className="ss-pop font-display text-[3vw] font-bold uppercase leading-none">
            {t.winner.team.name} win at {inr(t.winner.amount)}
          </p>
        ) : done ? (
          <p className="ss-pop font-display text-[3vw] font-bold uppercase leading-none text-[#E8B64C]">Lucky draw at {inr(results[results.length - 1]?.amount)}</p>
        ) : null}
      </div>
      {sound.off && (
        <button type="button" onClick={sound.enable} className="absolute bottom-[1vw] right-[1.2vw] rounded-full border border-white/30 px-[1vw] py-[0.4vw] text-[0.85vw] text-white/75">
          Turn sound on
        </button>
      )}
    </div>
  );
}

const COLOURS = ["#e8352b", "#E8B64C", "#3fb27f", "#8fa3c7", "#ffffff"];
function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {Array.from({ length: 70 }, (_, i) => (
        <span
          key={i}
          className="ss-fall absolute top-0 block h-[1.1vw] w-[0.55vw]"
          style={{ left: `${(i * 37) % 100}%`, background: COLOURS[i % COLOURS.length], animationDuration: `${2.6 + ((i * 13) % 20) / 10}s`, animationDelay: `-${((i * 29) % 40) / 10}s` }}
        />
      ))}
    </div>
  );
}

// Drum roll, hit and fanfare made on the spot (no files to load in the hall). Browsers keep sound off until
// someone clicks the page once, so the stage offers a button when that hasn't happened.
function useSound() {
  const ctx = useRef<AudioContext | null>(null);
  const [off, setOff] = useState(false);
  const [play] = useState(() => {
    const on = () => (ctx.current?.state === "running" ? ctx.current : null);
    const noise = (c: AudioContext, at: number, len: number, vol: number, freq: number) => {
      const buf = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * len)), c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = buf;
      f.type = "lowpass";
      f.frequency.value = freq;
      g.gain.value = vol;
      s.connect(f).connect(g).connect(c.destination);
      s.start(at);
    };
    const tone = (c: AudioContext, at: number, hz: number, len: number, vol: number) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = "triangle";
      o.frequency.value = hz;
      g.gain.setValueAtTime(vol, at);
      g.gain.exponentialRampToValueAtTime(0.001, at + len);
      o.connect(g).connect(c.destination);
      o.start(at);
      o.stop(at + len);
    };
    return {
      roll(s: number) {
        const c = on();
        if (c) for (let t = 0; t < s; t += 0.055) noise(c, c.currentTime + t, 0.09, 0.12 + (t / s) * 0.4, 900);
      },
      hit() {
        const c = on();
        if (!c) return;
        noise(c, c.currentTime, 0.45, 0.8, 1800);
        tone(c, c.currentTime, 82, 0.5, 0.7);
      },
      fanfare() {
        const c = on();
        if (c) [523, 659, 784, 1047].forEach((hz, i) => tone(c, c.currentTime + i * 0.15, hz, i === 3 ? 1.4 : 0.3, 0.35));
      },
    };
  });
  useEffect(() => {
    const C = window.AudioContext;
    if (!C) return;
    const c = new C();
    ctx.current = c;
    const look = () => setOff(c.state !== "running");
    look();
    c.onstatechange = look;
    const wake = () => void c.resume();
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    return () => {
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
      c.onstatechange = null;
      void c.close();
    };
  }, []);
  const [enable] = useState(() => () => void ctx.current?.resume());
  return { play, off, enable };
}
