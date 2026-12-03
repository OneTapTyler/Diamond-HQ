import Link from "next/link";

export type NearbyLeague = {
  id: number; slug: string | null; primary_color: string | null; name: string; city: string; state: string; zip: string;
  game_nights: string | null; division: string | null; description: string | null;
  miles: number; members: number;
};

export default function LeagueCard({ league }: { league: NearbyLeague }) {
  return (
    <Link href={`/${league.slug ?? league.id}`} target="_blank" rel="noopener"
      style={{ borderTop: `6px solid ${league.primary_color ?? "#d9622b"}` }}
      className="block rounded-2xl bg-white p-5 shadow-sm ring-1 ring-navy/10 hover:ring-clay hover:-translate-y-0.5 transition">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-lg">{league.name}</h3>
          <p className="text-xs font-mono text-navy/50">diamondhq.com/{league.slug ?? league.id}</p>
          <p className="text-navy/60 text-sm">{league.city}, {league.state} {league.zip}</p>
        </div>
        <span className="shrink-0 rounded-full bg-clay/10 text-clay text-sm font-bold px-3 py-1">
          {league.miles.toFixed(1)} mi
        </span>
      </div>
      {league.description && <p className="mt-3 text-sm text-navy/80">{league.description}</p>}
      <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
        {league.division && <span className="rounded-full bg-navy/5 px-3 py-1">{league.division}</span>}
        {league.game_nights && <span className="rounded-full bg-navy/5 px-3 py-1">{league.game_nights}</span>}
        <span className="rounded-full bg-grass/10 text-grass px-3 py-1">{league.members} players</span>
      </div>
    </Link>
  );
}
