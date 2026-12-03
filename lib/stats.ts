export type StatLine = { games: number; at_bats: number; hits: number; doubles: number; triples: number; home_runs: number; rbi: number; runs: number; walks: number };

export function avg(s: Pick<StatLine, "hits" | "at_bats">) {
  if (!s.at_bats) return ".000";
  const v = s.hits / s.at_bats;
  return v >= 1 ? v.toFixed(3) : v.toFixed(3).replace(/^0/, "");
}

export function slg(s: StatLine) {
  if (!s.at_bats) return ".000";
  const singles = s.hits - s.doubles - s.triples - s.home_runs;
  const v = (singles + 2 * s.doubles + 3 * s.triples + 4 * s.home_runs) / s.at_bats;
  return v >= 1 ? v.toFixed(3) : v.toFixed(3).replace(/^0/, "");
}
