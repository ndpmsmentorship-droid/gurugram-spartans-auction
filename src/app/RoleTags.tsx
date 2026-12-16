import type { RoleTag } from "@/lib/auction/role-tags";

// Role tags in the top leagues: "Death bowler · #2 in top leagues". Navy, so they never read as a category or a
// CricHeroes tag; the figures behind the rank are in the tooltip, or printed underneath with `detail`.
export default function RoleTags({ tags, detail = false, size = "sm" }: { tags?: RoleTag[] | null; detail?: boolean; size?: "sm" | "md" }) {
  if (!tags?.length) return null;
  const cls = size === "md" ? "px-3 py-1 text-[0.8rem]" : "px-1.5 py-0.5 text-[0.625rem] leading-none";
  return (
    <>
      {tags.map((t) => (
        <span key={t.k} className={detail ? "flex flex-wrap items-center gap-x-2 gap-y-1" : "contents"}>
          <span className={`whitespace-nowrap rounded-full font-semibold text-white ${cls}`} style={{ background: "#14274e" }} title={`#${t.rank} ${t.where ?? "in the top leagues this season"}: ${t.fig}`}>
            {t.label} · #{t.rank} {t.where ?? "in top leagues"}
          </span>
          {detail && <span className="text-[0.8rem] text-muted">{t.fig}</span>}
        </span>
      ))}
    </>
  );
}
