import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase";
import { avg, type StatLine } from "@/lib/stats";
import { joinLeague, leaveLeague } from "../leagues/actions";

type P = Promise<{ league: string }>;
const KIND: Record<string, string> = { league: "League", tournament: "Tournament", pickup: "Pickup game" };

async function findLeague(key: string) {
  const supabase = await supabaseServer();
  const q = supabase.from("leagues").select("*");
  const { data } = /^\d+$/.test(key) ? await q.eq("id", key).maybeSingle() : await q.eq("slug", key.toLowerCase()).maybeSingle();
  return data;
}

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const league = await findLeague((await params).league);
  return { title: league ? `${league.name} | Diamond HQ` : "Not found | Diamond HQ" };
}

async function LeagueHome({ params }: { params: P }) {
  const league = await findLeague((await params).league);
  if (!league) notFound();
  const supabase = await supabaseServer();
  const [{ data: members }, { data: stats }, { data: { user } }] = await Promise.all([
    supabase.from("league_members").select("user_id, role").eq("league_id", league.id),
    supabase.from("player_stats").select("*").eq("league_id", league.id),
    supabase.auth.getUser(),
  ]);
  const ids = (members ?? []).map((m) => m.user_id);
  const { data: profiles } = ids.length ? await supabase.from("profiles").select("id, display_name, position, jersey_number").in("id", ids) : { data: [] };
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
  const joined = !!user && ids.includes(user.id);
  const color = league.primary_color || "#1636d6";
  const path = `/${league.slug ?? league.id}`;
  const statRows = (stats ?? []) as (StatLine & { user_id: string })[];
  const leaders = [
    ["Batting average", [...statRows].filter((s) => s.at_bats >= 10).sort((a, b) => b.hits / b.at_bats - a.hits / a.at_bats)[0], (s: StatLine) => avg(s)],
    ["Home runs", [...statRows].sort((a, b) => b.home_runs - a.home_runs)[0], (s: StatLine) => s.home_runs],
    ["RBI", [...statRows].sort((a, b) => b.rbi - a.rbi)[0], (s: StatLine) => s.rbi],
  ] as const;
  const when = league.kind === "tournament" && league.starts_on
    ? new Date(league.starts_on + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })
    : league.game_nights;

  return (
    <>
      <section className="relative overflow-hidden text-white" style={{ background: `linear-gradient(150deg, ${color} 10%, #0a1238 95%)` }}>
        <span aria-hidden="true" className="absolute -right-10 bottom-[-4rem] font-display font-black text-[16rem] leading-none text-white/[.07] whitespace-nowrap">{league.name.split(" ")[0]}</span>
        <div className="relative max-w-6xl mx-auto px-5 pt-32 pb-16">
          <Link href="/" className="text-white/70 font-semibold hover:text-white">Diamond HQ</Link>
          <p className="mt-6 font-semibold text-white/80">{KIND[league.kind] ?? "League"}{league.division ? `, ${league.division}` : ""}</p>
          <h1 className="font-display font-black text-6xl sm:text-8xl leading-[.88] max-w-4xl">{league.name}</h1>
          <p className="mt-4 text-lg text-white/75">{league.city}, {league.state}{when ? `. ${when}.` : ""}</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            {joined ? (
              <form action={leaveLeague} className="flex items-center gap-4">
                <input type="hidden" name="league_id" value={league.id} /><input type="hidden" name="path" value={path} />
                <span className="rounded-full bg-white text-ink font-bold px-6 py-3">You&apos;re on the roster</span>
                <button className="text-white/70 underline text-sm">Leave</button>
              </form>
            ) : (
              <form action={joinLeague}>
                <input type="hidden" name="league_id" value={league.id} /><input type="hidden" name="path" value={path} />
                <button className="rounded-full bg-gold text-ink font-bold text-lg px-8 py-4 hover:bg-white transition-colors">
                  {user ? "Join league" : "Create a profile to join"}
                </button>
              </form>
            )}
            <span className="font-semibold text-white/80">{ids.length} {ids.length === 1 ? "player" : "players"} on the roster</span>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-5 py-14 grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-12">
          <section>
            <h2 className="font-display font-extrabold text-4xl">About</h2>
            <p className="mt-3 text-lg text-ink/75 whitespace-pre-line leading-relaxed">{league.description || "The commissioner hasn't added a description yet."}</p>
            {league.contact_email && <p className="mt-4">Questions? Email <a className="font-bold underline" style={{ color }} href={`mailto:${league.contact_email}`}>{league.contact_email}</a></p>}
          </section>
          <section>
            <h2 className="font-display font-extrabold text-4xl">Roster</h2>
            {ids.length ? (
              <ul className="mt-4 divide-y divide-ink/10 rounded-2xl bg-white ring-1 ring-ink/10">
                {ids.map((id) => { const p = byId.get(id); const role = members!.find((m) => m.user_id === id)?.role; return (
                  <li key={id}><Link href={`/players/${id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-chalk">
                    <span className="font-display font-black text-2xl w-10" style={{ color }}>{p?.jersey_number ? `#${p.jersey_number}` : ""}</span>
                    <span className="font-semibold">{p?.display_name ?? "Player"}</span>
                    <span className="ml-auto text-sm text-ink/50">{role === "commissioner" ? "Commissioner" : p?.position}</span>
                  </Link></li>
                ); })}
              </ul>
            ) : <p className="mt-3 text-ink/60">Nobody has joined yet. Be the first on the roster.</p>}
          </section>
        </div>
        <aside>
          <h2 className="font-display font-extrabold text-4xl">League leaders</h2>
          <div className="mt-4 space-y-3">
            {leaders.map(([title, s, fmt]) => (
              <div key={title} className="rounded-2xl bg-ink text-white p-5">
                <p className="text-sm font-semibold text-white/60">{title}</p>
                {s ? (
                  <p className="mt-1 flex items-baseline justify-between gap-3">
                    <Link href={`/players/${s.user_id}`} className="font-semibold hover:underline">{byId.get(s.user_id)?.display_name ?? "Player"}</Link>
                    <span className="font-display font-black text-4xl text-gold">{fmt(s)}</span>
                  </p>
                ) : <p className="mt-1 text-white/50">No games recorded yet</p>}
              </div>
            ))}
          </div>
        </aside>
      </div>
    </>
  );
}

export default function LeaguePage({ params }: { params: P }) {
  return <Suspense fallback={<div className="h-96 bg-royal" />}><LeagueHome params={params} /></Suspense>;
}
