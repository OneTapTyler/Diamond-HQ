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
    ? new Date(r.starts_on + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : r.game_nights;
  return (
    <Link href={`/${r.slug ?? r.id}`} target="_blank" rel="noopener"
      className="group grid grid-cols-[10px_1fr] overflow-hidden rounded-2xl bg-white ring-1 ring-ink/10 hover:ring-ink/30 transition-shadow hover:shadow-[0_18px_40px_-20px_rgba(10,18,56,.5)]">
      <span style={{ background: color }} />
      <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold" style={{ color }}>{KIND_LABEL[r.kind] ?? "League"}{r.division ? `, ${r.division}` : ""}</p>
          <h3 className="font-display font-extrabold text-3xl leading-tight group-hover:underline decoration-4 underline-offset-4">{r.name}</h3>
          <p className="text-ink/60">{r.city}, {r.state}{when ? ` · ${when}` : ""}</p>
        </div>
        <div className="flex sm:flex-col items-center sm:items-end gap-x-5 gap-y-1 shrink-0">
          {r.miles !== null && <p className="font-display font-extrabold text-4xl leading-none">{r.miles < 1 ? "<1" : Math.round(r.miles)}<span className="text-lg text-ink/50"> mi</span></p>}
          <p className="text-sm text-ink/60">{r.members} {r.members === 1 ? "player" : "players"}</p>
          <span className="rounded-full bg-ink text-white text-sm font-bold px-4 py-2">View &amp; join</span>
        </div>
      </div>
    </Link>
  );
}
