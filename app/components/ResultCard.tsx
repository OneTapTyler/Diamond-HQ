import Link from "next/link";

export type SearchResult = {
  id: number; slug: string | null; primary_color: string | null; name: string; kind: string; starts_on: string | null;
  city: string; state: string; zip: string; game_nights: string | null; division: string | null;
  description: string | null; miles: number | null; members: number;
};
const KIND_LABEL: Record<string, string> = { league: "League", tournament: "Tournament", pickup: "Pickup game" };

export default function ResultCard({ r }: { r: SearchResult }) {
  const color = r.primary_color ?? "#1636d6";
  const when = r.kind === "tournament" && r.starts_on
    ? new Date(r.starts_on + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : r.game_nights;
  return (
    <Link href={`/${r.slug ?? r.id}`} target="_blank" rel="noopener"
      className="group relative flex flex-col sm:flex-row sm:items-center gap-5 justify-between overflow-hidden rounded-3xl border border-white/10 bg-white/[.04] p-6 sm:p-7 text-white hover:border-white/25 hover:bg-white/[.06] transition-colors">
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5" style={{ background: color, boxShadow: `0 0 30px 4px ${color}` }} />
      <div className="min-w-0 pl-2">
        <p className="text-sm font-semibold text-white/55">{KIND_LABEL[r.kind] ?? "League"}{r.division ? `, ${r.division}` : ""}</p>
        <h3 className="mt-1 font-display font-extrabold text-3xl sm:text-4xl leading-none">{r.name}</h3>
        <p className="mt-2 text-white/60">{r.city}, {r.state}{when ? `. ${when}` : ""}</p>
      </div>
      <div className="flex items-center gap-6 shrink-0 pl-2 sm:pl-0">
        {r.miles !== null && <p className="font-display font-extrabold text-5xl leading-none tabular-nums">{r.miles < 1 ? "<1" : Math.round(r.miles)}<span className="text-lg text-white/40"> mi</span></p>}
        <div className="text-right">
          <p className="text-sm text-white/55">{r.members} {r.members === 1 ? "player" : "players"}</p>
          <span className="mt-1 inline-block rounded-full bg-white text-night text-sm font-bold px-5 py-2 group-hover:bg-gold transition-colors">View league</span>
        </div>
      </div>
    </Link>
  );
}
