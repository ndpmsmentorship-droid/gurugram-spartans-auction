import "server-only";

// The Planner and War Room show only players in the Season 2 pool: a
// scout_players row counts when a live registration (paid, not rejected)
// matches it — by its reg:<id> source, its CricHeroes id or its name, the same
// matching "Add approved players to the pool" uses. Players already sold to a
// team always stay, so squads and purses never lose a row.
const SEASON = "SDLL-S2";
const OUT = new Set(["rejected", "awaiting_payment"]);

const chId = (link: string | null | undefined) =>
  link?.match(/player-profile\/(\d+)/)?.[1] ?? link?.match(/\/(\d{4,})(?:\/|$)/)?.[1] ?? null;
const nameKey = (n: string | null | undefined) => (n ?? "").toLowerCase().replace(/\s+/g, " ").trim();

type Scout = { id: string; full_name: string | null; cricheroes_link?: string | null; source_id?: string | null; team_id?: string | null };

// `only`: registration ids to keep (the War Room passes the auction pool — the hall's locked list; 18 Dec 2026:
// "all the suggestion have to strictly work with the ppl in the most recent pool"). Players already with a team stay.
// `tag`: told which registration each kept player matched (null when kept only for being on a team without a match).
export async function inRegistrationPool<T extends Scout>(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sb: { from: (t: string) => any },
  players: T[],
  only?: Set<string>,
  tag?: (p: T, regId: string | null) => void,
  match?: (p: Scout) => string | null,
): Promise<T[]> {
  const regOf = match ?? (await registrationMatcher(sb));
  return players.filter((p) => {
    const reg = regOf(p);
    const keep = !!p.team_id || (!!reg && (!only || only.has(reg)));
    if (keep) tag?.(p, reg);
    return keep;
  });
}

// Which live Season 2 registration a scout_players row is (or null): its reg:<id> source, its CricHeroes id, or its
// name. Read once per page and reused for every list on it.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function registrationMatcher(sb: { from: (t: string) => any }): Promise<(p: Scout) => string | null> {
  const { data: regs } = await sb
    .from("registrations")
    .select("id, phone, full_name, status, cricheroes_link, master_id")
    .eq("season", SEASON);
  const live = ((regs ?? []) as { id: string; phone: string | null; full_name: string | null; status: string; cricheroes_link: string | null; master_id: string | null }[])
    .filter((r) => !OUT.has(r.status));
  const masterIds = live.map((r) => r.master_id).filter(Boolean) as string[];
  const { data: masters } = masterIds.length
    ? await sb.from("player_master").select("id, full_name, cricheroes_link").in("id", masterIds)
    : { data: [] };
  const mById = new Map(((masters ?? []) as { id: string; full_name: string | null; cricheroes_link: string | null }[]).map((m) => [m.id, m]));

  const regIds = new Set(live.map((r) => r.id));
  const chToReg = new Map<string, string>();
  // name -> the CricHeroes ids registered under it ("" = a registration with no readable id), and the registration
  const names = new Map<string, { ids: Set<string>; reg: string }>();
  for (const r of live) {
    const m = r.master_id ? mById.get(r.master_id) : undefined;
    const ids = [chId(r.cricheroes_link), chId(m?.cricheroes_link)].filter(Boolean) as string[];
    for (const c of ids) if (!chToReg.has(c)) chToReg.set(c, r.id);
    for (const n of [nameKey(r.full_name), nameKey(m?.full_name)]) {
      if (!n) continue;
      const e = names.get(n) ?? { ids: new Set<string>(), reg: r.id };
      if (ids.length) ids.forEach((c) => e.ids.add(c));
      else e.ids.add("");
      names.set(n, e);
    }
  }
  // Same name is not the same person (12 Nov: a USCL-pool "Nitin Yadav", CricHeroes 487209, rode in
  // on registrant Nitin Yadav, 944570): when both sides carry a CricHeroes id, the ids must agree.
  const sameName = (p: Scout): string | null => {
    const e = names.get(nameKey(p.full_name));
    if (!e) return null;
    const c = chId(p.cricheroes_link);
    return !c || e.ids.has("") || e.ids.has(c) ? e.reg : null;
  };
  return (p: Scout): string | null => {
    const src = p.source_id?.startsWith("reg:") ? p.source_id.slice(4) : null;
    if (src && regIds.has(src)) return src;
    const c = chId(p.cricheroes_link);
    if (c && chToReg.has(c)) return chToReg.get(c)!;
    return sameName(p);
  };
}
