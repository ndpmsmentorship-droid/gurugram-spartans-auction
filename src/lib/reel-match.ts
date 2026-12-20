// Which uploaded reel belongs to which player, by file name ("Gaurav Kumar.mp4", "Gaurav Kumar - Goa Monks reel.mp4").
// Strict on purpose: a wrong reel on a player is worse than none. A one-word name ("Rahul") needs a file called just
// that. A longer name must appear whole in the file name, and the longest name wins. Two players with the same name: none.
const NOISE = new Set("reel reels auction sll sll2 s2 season final edit edited video new player sold mp4 mov m4v webm copy hd v1 v2 v3 the".split(" "));
const words = (s: string) => s.toLowerCase().replace(/\.(mp4|mov|m4v|webm|avi|mkv)$/i, "").replace(/[^a-z]+/g, " ").trim().split(" ").filter(Boolean);

export function matchReels(files: { name: string; url: string }[], players: { reg: string; name: string }[]): Map<string, string> {
  const keys = players.map((p) => ({ reg: p.reg, w: words(p.name) })).filter((p) => p.w.length);
  const same = new Map<string, number>();
  for (const k of keys) same.set(k.w.join(" "), (same.get(k.w.join(" ")) ?? 0) + 1);
  const out = new Map<string, string>();
  for (const f of files) {
    const all = words(f.name), bare = all.filter((w) => !NOISE.has(w)).join(" ");
    const hay = ` ${all.join(" ")} `;
    const hit = keys
      .filter((k) => same.get(k.w.join(" ")) === 1)
      .filter((k) => bare === k.w.join(" ") || (k.w.length > 1 && hay.includes(` ${k.w.join(" ")} `)))
      .sort((a, b) => b.w.length - a.w.length)[0];
    if (hit && !out.has(hit.reg)) out.set(hit.reg, f.url);
  }
  return out;
}

// A link-shared Drive folder, read from Google's own public list view (no key needed).
const unescape = (s: string) => s.replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d))).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
export function parseFolder(html: string): { files: { name: string; url: string }[]; folders: string[] } {
  const files: { name: string; url: string }[] = [], folders: string[] = [];
  for (const part of html.split('<div class="flip-entry" id="entry-').slice(1)) {
    const id = part.match(/^([\w-]+)"/)?.[1];
    const name = unescape(part.match(/class="flip-entry-title">([^<]*)</)?.[1] ?? "").trim();
    if (!id || !name) continue;
    if (/drive\.google\.com\/drive\/folders\//.test(part)) folders.push(id);
    else files.push({ name, url: `https://drive.google.com/file/d/${id}/view` });
  }
  return { files, folders };
}
