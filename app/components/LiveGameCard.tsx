import Link from "next/link";
import type { LiveGame } from "@/lib/live";

const ordinal = (n: number) => n + (["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th");

/** A mini diamond: lit bases have a runner on them. */
export function MiniDiamond({ first, second, third, size = 84 }: { first: boolean; second: boolean; third: boolean; size?: number }) {
  const base = (on: boolean, x: number, y: number) => (
    <rect x={x - 9} y={y - 9} width="18" height="18" transform={`rotate(45 ${x} ${y})`}
      fill={on ? "var(--color-gold)" : "transparent"} stroke={on ? "var(--color-gold)" : "rgba(255,255,255,.45)"} strokeWidth="2.5" />
  );
  const runners = [first && "first", second && "second", third && "third"].filter(Boolean);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={runners.length ? `Runner on ${runners.join(" and ")}` : "Bases empty"}>
      <path d="M50 88 L88 50 L50 12 L12 50 Z" fill="rgba(46,160,67,.25)" stroke="rgba(255,255,255,.15)" strokeWidth="1.5" />
      {base(second, 50, 18)}{base(third, 18, 50)}{base(first, 82, 50)}
      <path d="M44 82 h12 v6 l-6 6 l-6 -6 Z" fill="rgba(255,255,255,.85)" />
    </svg>
  );
}

export function Outs({ outs }: { outs: number }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`${outs} ${outs === 1 ? "out" : "outs"}`}>
      {[0, 1].map((i) => <span key={i} className={`size-3 rounded-full ${i < outs ? "bg-cardinal" : "bg-white/15 ring-1 ring-white/30"}`} />)}
      <span className="ml-1 text-xs font-semibold text-white/60">{outs} {outs === 1 ? "out" : "outs"}</span>
    </div>
  );
}

export default function LiveGameCard({ g }: { g: LiveGame }) {
  const path = `/${g.league?.slug ?? g.league_id}`;
  const color = g.league?.primary_color || "#1636d6";
  const rows: [string, number | null, boolean][] = [
    [g.away?.name ?? "Away", g.away_score, g.inning_half === "top"],
    [g.home?.name ?? "Home", g.home_score, g.inning_half === "bottom"],
  ];
  return (
    <Link href={path} className="group block rounded-3xl glass border border-white/10 hover:border-white/30 transition-colors overflow-hidden">
      <div className="h-1.5" style={{ background: color }} />
      <div className="p-5">
        <div className="flex items-center justify-between gap-3 text-xs font-semibold">
          <span className="inline-flex items-center gap-2 text-cardinal uppercase tracking-wider"><span className="size-2 rounded-full bg-cardinal animate-pulse" />Live</span>
          <span className="truncate text-white/55">{g.league?.name}</span>
        </div>
        <div className="mt-4 grid grid-cols-[1fr_auto] items-center gap-4">
          <table className="w-full">
            <caption className="sr-only">Score</caption>
            <tbody>
              {rows.map(([name, score, batting]) => (
                <tr key={name}>
                  <th scope="row" className="py-1 text-left font-display font-extrabold text-2xl text-white truncate max-w-0 w-full">
                    {name}{batting && <span className="sr-only"> (batting)</span>}
                    {batting && <span aria-hidden="true" className="ml-2 inline-block size-2 rounded-full bg-gold align-middle" />}
                  </th>
                  <td className="py-1 pl-3 text-right font-display font-black text-4xl tabular-nums text-white">{score ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <MiniDiamond first={g.on_first} second={g.on_second} third={g.on_third} />
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-sm font-bold text-white/85">{g.inning_half === "top" ? "Top" : "Bottom"} {ordinal(g.inning)}</span>
          <Outs outs={g.outs} />
        </div>
        {g.field && <p className="mt-2 text-xs text-white/45">{g.field}</p>}
      </div>
    </Link>
  );
}
