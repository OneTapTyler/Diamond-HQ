import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase";
import { avg, slg, type StatLine } from "@/lib/stats";
import PageHero from "../../components/PageHero";

type P = Promise<{ id: string }>;
type Row = StatLine & { season: string; leagues: { name: string; slug: string | null; id: number } | null };

async function Player({ params }: { params: P }) {
  const { id } = await params;
  const supabase = await supabaseServer();
  const [{ data: p }, { data: stats }, { data: memberships }, { data: { user } }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
    supabase.from("player_stats").select("*, leagues(id, name, slug)").eq("user_id", id).order("season", { ascending: false }),
    supabase.from("league_members").select("role, leagues(id, name, slug, primary_color, city, state)").eq("user_id", id),
    supabase.auth.getUser(),
  ]);
  if (!p) notFound();
  const rows = (stats ?? []) as unknown as Row[];
  const total = rows.reduce((t, r) => { for (const k of ["games", "at_bats", "hits", "doubles", "triples", "home_runs", "rbi", "runs", "walks"] as const) t[k] += r[k]; return t; },
    { games: 0, at_bats: 0, hits: 0, doubles: 0, triples: 0, home_runs: 0, rbi: 0, runs: 0, walks: 0 });
  const details = [p.position, p.bats && `Bats ${p.bats.toLowerCase()}`, p.throws && `throws ${p.throws.toLowerCase()}`, p.hometown].filter(Boolean).join(", ");

  return (
    <>
      <PageHero title={p.display_name} sub={details || undefined}>
        {p.jersey_number && <p className="font-display font-extrabold text-7xl text-gold leading-none mb-2">#{p.jersey_number}</p>}
      </PageHero>
      <div className="max-w-6xl mx-auto px-5 py-12 space-y-12">
        {user?.id === id && <Link href="/profile" className="inline-block rounded-full ring-2 ring-ink/15 px-5 py-2 font-semibold hover:ring-ink">Edit profile</Link>}

        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[["Career AVG", avg(total)], ["Home runs", total.home_runs], ["RBI", total.rbi], ["Games", total.games]].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-white ring-1 ring-ink/10 p-5">
              <p className="font-display font-extrabold text-5xl text-royal leading-none">{v}</p>
              <p className="mt-1 text-sm font-semibold text-ink/60">{k}</p>
            </div>
          ))}
        </section>

        <section>
          <h2 className="font-display font-extrabold text-4xl">Season by season</h2>
          {rows.length ? (
            <div className="mt-4 overflow-x-auto rounded-2xl bg-white ring-1 ring-ink/10">
              <table className="w-full text-left tabular-nums">
                <thead className="text-sm text-ink/50 bg-chalk"><tr>{["Season", "League", "G", "AB", "H", "HR", "RBI", "R", "BB", "AVG", "SLG"].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-ink/5">
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td className="px-4 py-3">{r.season}</td>
                      <td className="px-4 py-3 font-semibold">{r.leagues ? <Link className="hover:underline" href={`/${r.leagues.slug ?? r.leagues.id}`}>{r.leagues.name}</Link> : "—"}</td>
                      {[r.games, r.at_bats, r.hits, r.home_runs, r.rbi, r.runs, r.walks].map((v, j) => <td key={j} className="px-4 py-3">{v}</td>)}
                      <td className="px-4 py-3 font-bold text-royal">{avg(r)}</td><td className="px-4 py-3">{slg(r)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="mt-3 text-ink/60">No stats yet. They appear here once a commissioner records a game.</p>}
        </section>

        <section>
          <h2 className="font-display font-extrabold text-4xl">Leagues</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {(memberships ?? []).map((m: any) => m.leagues && (
              <Link key={m.leagues.id} href={`/${m.leagues.slug ?? m.leagues.id}`} className="rounded-full bg-white ring-1 ring-ink/10 pl-2 pr-5 py-2 font-semibold flex items-center gap-3 hover:ring-ink/40">
                <span className="size-7 rounded-full" style={{ background: m.leagues.primary_color ?? "#1636d6" }} />
                {m.leagues.name}{m.role === "commissioner" && <span className="text-xs text-ink/50">Commissioner</span>}
              </Link>
            ))}
            {!memberships?.length && <p className="text-ink/60">Hasn&apos;t joined a league yet.</p>}
          </div>
        </section>
      </div>
    </>
  );
}

export default function PlayerPage({ params }: { params: P }) {
  return <Suspense fallback={<div className="h-96 bg-royal" />}><Player params={params} /></Suspense>;
}
