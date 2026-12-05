/** Shared scorebook rules, used by the tap pad in the browser and by the server when saving. */

export type Bases = { first: number | null; second: number | null; third: number | null };
export const EMPTY: Bases = { first: null, second: null, third: null };

export const PRIMARY: [code: string, label: string][] = [
  ["1B", "Single"], ["2B", "Double"], ["3B", "Triple"], ["HR", "Home run"],
  ["BB", "Walk"], ["K", "Strikeout"], ["FO", "Pop / fly out"], ["GO", "Groundout"],
];
export const MORE: [code: string, label: string][] = [["SF", "Sac fly"], ["ROE", "Reached on error"]];
export const LABEL: Record<string, string> = Object.fromEntries([...PRIMARY, ...MORE, ["FC", "Fielder’s choice"]]);

const OUTS = new Set(["K", "FO", "GO", "SF"]);
export const isOut = (code: string) => OUTS.has(code);

export function readBases(v: unknown): Bases {
  const b = (v ?? {}) as Partial<Bases>;
  return { first: b.first ?? null, second: b.second ?? null, third: b.third ?? null };
}
export const runnersOn = (b: Bases) => [b.third, b.second, b.first].filter((x): x is number => x !== null);

/**
 * What a play would normally do: who is likely to score, and whether to ask the book keeper.
 * Home runs and forced walks score on their own; hits and sac flies ask "did anyone score?".
 */
export function suggest(b: Bases, code: string, batter: number) {
  const lead = runnersOn(b); // third, second, first order
  const pos = (id: number) => (b.third === id ? 3 : b.second === id ? 2 : 1);
  switch (code) {
    case "HR": return { scorers: [...lead, batter], ask: false };
    case "3B": return { scorers: lead, ask: lead.length > 0 };
    case "2B": return { scorers: lead.filter((r) => pos(r) >= 2), ask: lead.length > 0 };
    case "1B": case "ROE": return { scorers: lead.filter((r) => pos(r) === 3), ask: lead.length > 0 };
    case "SF": return { scorers: b.third !== null ? [b.third] : [], ask: lead.length > 0 };
    case "BB": return { scorers: b.first !== null && b.second !== null && b.third !== null ? [b.third] : [], ask: false };
    default: return { scorers: [] as number[], ask: false };
  }
}

/**
 * Where everyone stands after the play, given who the book keeper says scored.
 * A runner with no open base ahead of the batter must have scored, so they're added to `scored`.
 */
export function resolve(b: Bases, code: string, batter: number, scorers: number[]): { bases: Bases; scored: number[] } {
  const scored = new Set(scorers);
  if (code === "HR") return { bases: { ...EMPTY }, scored: [...runnersOn(b), batter] };
  if (code === "K" || code === "FO" || code === "GO") return { bases: { ...b }, scored: [] };
  if (code === "BB") {
    // Only forced runners move; a runner forced home scores
    const n: Bases = { ...b, first: batter };
    if (b.first !== null) {
      n.second = b.first;
      if (b.second !== null) {
        n.third = b.second;
        if (b.third !== null) scored.add(b.third);
      }
    }
    return { bases: n, scored: [...scored].filter((id) => id !== batter) };
  }
  const batterBase = code === "3B" ? 3 : code === "2B" ? 2 : code === "SF" ? 0 : 1;
  const bump = code === "SF" ? 0 : batterBase;
  const slots: (number | null)[] = [null, null, null, null]; // bases 1..3
  if (batterBase) slots[batterBase] = batter;
  // Lead runner first, so trailing runners never pass them
  for (const [id, from] of [[b.third, 3], [b.second, 2], [b.first, 1]] as [number | null, number][]) {
    if (id === null || scored.has(id)) continue;
    let to = Math.min(3, from + bump);
    while (to > batterBase && slots[to] !== null) to--;
    if (to <= batterBase) { scored.add(id); continue; }
    slots[to] = id;
  }
  return { bases: { first: slots[1], second: slots[2], third: slots[3] }, scored: [...scored] };
}
