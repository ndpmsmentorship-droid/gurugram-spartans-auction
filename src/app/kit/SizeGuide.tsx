// The size guide on the owners' Team kit page and each player's kit link (Nikhil, 26 Dec 2026: "improve the size chart
// to avoid confusion"). Leads with the LETTER; the maker's numbers are size codes, not body inches. The maker's own
// measurements (Downloads/SDLL/Team kit/Jersey Suneja.pdf, garment laid flat) sit below, with the letter on each column.
import { LOWER_CODE_LETTER, T_LETTER } from "@/lib/kit-rules";

const CODES = ["28", "30", "32", "34", "36", "38", "40", "42", "44"];
const TSHIRT: [string, number[]][] = [
  ["Length", [22, 23, 24, 25, 26, 27, 28, 29, 30]],
  ["Chest (flat)", [14.5, 15.5, 16.5, 17.5, 18.5, 19.5, 20.5, 21.5, 22.5]],
  ["Bottom (flat)", [14.5, 15.5, 16.5, 17.5, 18.5, 19.5, 20.5, 21.5, 22.5]],
  ["Arm hole", [7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11]],
  ["Shoulder", [10.5, 11.5, 12.5, 13.5, 14.5, 15.5, 16.5, 17.5, 18.5]],
  ["Sleeve, half", [7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11]],
  ["Sleeve, full", [19.5, 20.5, 21, 22, 23, 24, 25, 25, 26]],
];
const LOWER: [string, number[]][] = [
  ["Length", [28, 30, 32, 34, 36, 38, 40, 42, 44]],
  ["Waist (flat)", [21.5, 22.5, 23.5, 24.5, 25.5, 26.5, 27.5, 28.5, 29.5]],
  ["Thighs", [11, 11.5, 12, 12.5, 13, 13.5, 14.5, 15.5, 16.5]],
  ["Bottom hole", [7, 7.5, 8, 8.5, 9, 9.5, 10, 10, 10]],
  ["Rise", [11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15]],
];
// Letter → codes. Chest all round = the maker's flat chest × 2 (sizes past 44 continue the 2-inch steps).
const PICK: [string, string, string][] = [["M", "38", "30"], ["L", "40", "32"], ["XL", "42", "34"], ["2XL", "44", "36"], ["3XL", "46", "38"], ["4XL", "48", "40"], ["5XL", "50", "42"], ["6XL", "52", "44"]];
const chest = (code: string) => 2 * (14.5 + (Number(code) - 28) / 2);

function Maker({ title, rows, letters }: { title: string; rows: [string, number[]][]; letters: Record<string, string> }) {
  return (
    <div className="min-w-0">
      <h5 className="font-display text-sm uppercase tracking-wide">{title}</h5>
      <div className="mt-1.5 overflow-x-auto rounded-[10px] border border-line">
        <table className="w-full text-center text-[0.78rem] tabular-nums">
          <thead className="bg-wash">
            <tr><th className="px-2 py-1 text-left font-mono text-[0.68rem] uppercase">Letter</th>{CODES.map((c) => <th key={c} className="px-1.5 py-1 font-semibold">{letters[c] ?? "–"}</th>)}</tr>
            <tr><th className="px-2 py-1 text-left font-mono text-[0.68rem] uppercase text-muted">Code</th>{CODES.map((c) => <th key={c} className="px-1.5 py-1 font-mono text-[0.7rem] font-normal text-muted">{c}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map(([n, v]) => (
              <tr key={n} className="border-t border-line even:bg-[#f6f9fe]"><td className="whitespace-nowrap px-2 py-1 text-left font-medium">{n}</td>{v.map((x, i) => <td key={i} className="px-1.5 py-1">{x}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function SizeGuide({ compact = false }: { compact?: boolean }) {
  return (
    <div className="min-w-0">
      <div className="rounded-[12px] border border-[#ddbd78] bg-[#fbf3df] px-4 py-3 text-[0.88rem] leading-relaxed">
        <p className="font-semibold">Choose by the LETTER: M, L, XL…</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5">
          <li>The numbers (38, 40, 32…) are the maker&rsquo;s size codes, <b>not your chest or waist in inches</b>. A 36-inch waist is <b>not</b> lower 36.</li>
          <li>Your lower is normally the <b>same letter as your T-shirt, or one smaller</b>. T-shirt L &rarr; lower L or M.</li>
          <li>Between two sizes? Take the larger one.</li>
        </ul>
      </div>

      <div className="mt-3 overflow-x-auto rounded-[10px] border border-line">
        <table className="w-full text-center text-[0.82rem] tabular-nums">
          <thead className="bg-ink text-white">
            <tr><th className="px-2.5 py-2 text-left font-mono text-[0.7rem] uppercase">Your size</th>{PICK.map(([l]) => <th key={l} className="px-2 py-2 font-display text-[0.95rem]">{l}</th>)}</tr>
          </thead>
          <tbody>
            <tr className="border-t border-line"><td className="whitespace-nowrap px-2.5 py-1.5 text-left font-medium">T-shirt code</td>{PICK.map(([l, t]) => <td key={l} className="px-2 py-1.5 font-semibold">{t}</td>)}</tr>
            <tr className="border-t border-line bg-[#f6f9fe]"><td className="whitespace-nowrap px-2.5 py-1.5 text-left text-muted">T-shirt chest, all round</td>{PICK.map(([l, t]) => <td key={l} className="px-2 py-1.5 text-muted">{chest(t)}&Prime;</td>)}</tr>
            <tr className="border-t border-line"><td className="whitespace-nowrap px-2.5 py-1.5 text-left font-medium">Lower code</td>{PICK.map(([l, , lo]) => <td key={l} className="px-2 py-1.5 font-semibold">{lo}</td>)}</tr>
            <tr className="border-t border-line bg-[#f6f9fe]"><td className="whitespace-nowrap px-2.5 py-1.5 text-left text-muted">Lower length</td>{PICK.map(([l, , lo]) => <td key={l} className="px-2 py-1.5 text-muted">{lo}&Prime;</td>)}</tr>
          </tbody>
        </table>
      </div>
      <p className="mt-1.5 text-[0.78rem] text-muted">Chest all round is the T-shirt itself; it should be 1&ndash;2 inches more than your chest. Also: T-shirt XS = 34, S = 36; lower S = 28.</p>

      <details className="mt-3" open={!compact}>
        <summary className="cursor-pointer text-[0.85rem] font-semibold">The maker&rsquo;s full measurements (inches, garment laid flat)</summary>
        <div className="mt-2 grid gap-4 lg:grid-cols-2">
          <Maker title="T-shirt" rows={TSHIRT} letters={T_LETTER} />
          <Maker title="Lower" rows={LOWER} letters={LOWER_CODE_LETTER} />
        </div>
      </details>
    </div>
  );
}
