import { Suspense } from "react";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase";
import { lookupZip } from "@/lib/geo";
import Finder from "./components/Finder";
import HeroCard from "./components/HeroCard";
import StadiumLights from "./components/StadiumLights";
import FieldArt from "./components/FieldArt";
import { Crest } from "./components/Logo";
import ResultCard, { type SearchResult } from "./components/ResultCard";
import LiveGames from "./components/LiveGames";

type SP = Promise<{ mode?: string; zip?: string; q?: string; miles?: string; kind?: string }>;

async function FinderBox({ searchParams }: { searchParams: SP }) {
  const p = await searchParams;
  return <Finder initial={{ mode: p.mode ?? "zip", zip: p.zip ?? "", q: p.q ?? "", miles: Number(p.miles) || 25, kind: p.kind ?? "" }} />;
}

async function Results({ searchParams }: { searchParams: SP }) {
  const { mode = "zip", zip, q, miles = "25", kind } = await searchParams;
  const byName = mode === "name";
  if (byName ? !q : !zip) return null;
  let place: ReturnType<typeof lookupZip> = null;
  if (!byName) {
    place = lookupZip(zip!);
    if (!place) return <Empty title={`We couldn't find zip code ${zip}.`} body="Check the five digits and search again." />;
  }
  const supabase = await supabaseServer();
  const { data, error } = await supabase.rpc("search_leagues", {
    lat: place?.latitude ?? null, lng: place?.longitude ?? null,
    max_miles: Number(miles) || 25, q: byName ? q : null, kinds: kind ? [kind] : null,
  });
  if (error) return <Empty title="Search isn't working right now." body="Try again in a minute." />;
  const results = (data ?? []) as SearchResult[];
  const where = byName ? `matching “${q}”` : `within ${miles} miles of ${place!.city}, ${place!.state}`;
  if (!results.length) return <Empty title={`No Diamond HQ leagues ${where} yet.`} body={byName ? "Check the spelling, or search by zip code instead." : "Slide the distance further, or bring your own league onto Diamond HQ."} cta />;
  return (
    <div>
      <h2 className="font-display font-extrabold text-4xl text-white">{results.length} {results.length === 1 ? "league" : "leagues"} {where}</h2>
      <div className="mt-6 grid gap-4">{results.map((r) => <ResultCard key={r.id} r={r} />)}</div>
    </div>
  );
}

function Empty({ title, body, cta }: { title: string; body: string; cta?: boolean }) {
  return (
    <div className="mt-12 rounded-3xl border border-dashed border-white/20 p-10 text-center text-white">
      <p className="font-display font-extrabold text-3xl">{title}</p>
      <p className="mt-2 text-white/60">{body}</p>
      {cta && <Link href="/leagues/new" className="mt-6 inline-block rounded-full bg-white text-night font-bold px-6 py-3 hover:bg-gold transition-colors">Register your league</Link>}
    </div>
  );
}


export default function Home({ searchParams }: { searchParams: SP }) {
  return (
    <div className="bg-night text-white">
      {/* Hero: night game under the lights */}
      <section className="relative overflow-hidden grain">
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_0%,#1b3dd6_0%,#0b1550_45%,#060a1f_85%)]" aria-hidden="true" />
        <StadiumLights />
        <FieldArt />
        <div className="relative max-w-6xl mx-auto px-5 pt-32 pb-20 min-h-[92vh] flex flex-col items-center justify-center text-center">
          <h1><span className="sr-only">Diamond HQ</span><Crest height={300} priority className="w-auto h-[200px] sm:h-[280px] lg:h-[300px] drop-shadow-[0_20px_60px_rgba(255,194,46,.35)]" /></h1>
          <p className="mt-4 font-display font-extrabold italic text-2xl sm:text-3xl text-white/85 -skew-x-6">Every at-bat counts.</p>
          <p className="mt-4 text-lg text-white/60 max-w-xl">Join a softball league near you. Make your player profile once, and every hit goes on your record.</p>
          <div id="find" className="mt-10 w-full scroll-mt-24">
            <Suspense fallback={<div className="h-20 max-w-3xl mx-auto rounded-full bg-white/10" />}><FinderBox searchParams={searchParams} /></Suspense>
          </div>
        </div>
        <div id="results" className="relative max-w-6xl mx-auto px-5 pb-20 empty:pb-0 scroll-mt-24">
          <Suspense fallback={null}><Results searchParams={searchParams} /></Suspense>
        </div>
      </section>

      {/* Live games: yours when signed in, everyone's otherwise */}
      <Suspense fallback={null}><LiveGames /></Suspense>

      {/* How it works: a real sequence */}
      <section className="border-t hairline">
        <div className="max-w-6xl mx-auto px-5 py-28">
          <h2 className="font-display font-black italic text-5xl sm:text-7xl leading-[.9] max-w-3xl">From the couch to the lineup card in three steps</h2>
          <ol className="mt-16 grid gap-12 md:grid-cols-3">
            {[
              ["Find your league", "Search by zip code or name. Slide the distance to see what's close, or what's worth the drive."],
              ["Build your profile", "Name, number, position, how you bat. One profile carries you into every Diamond HQ league."],
              ["Play and get credit", "Your commissioner records the box score. Your average, homers and RBI update on your profile for everyone to see."],
            ].map(([t, b], i) => (
              <li key={t}>
                <span className="font-display font-black text-8xl leading-none gold-metal">{i + 1}</span>
                <h3 className="mt-4 font-display font-extrabold text-3xl">{t}</h3>
                <p className="mt-3 text-white/60 leading-relaxed">{b}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Formats */}
      <section className="max-w-6xl mx-auto px-5 pb-28">
        <h2 className="font-display font-black italic text-5xl sm:text-7xl leading-[.9]">Leagues and tournaments</h2>
        <div className="mt-12 grid gap-5 lg:grid-cols-[1fr_1.35fr]">
          <Link href="/?kind=league#find" className="group relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#2f5bff] to-[#0e1f7a] p-8 min-h-[380px] flex flex-col justify-end">
            <h3 className="relative font-display font-black italic text-6xl leading-none">Leagues</h3>
            <p className="relative mt-4 text-lg text-white/80">Full seasons on weeknights and weekends. Rosters, box scores, standings and leaders, all kept for you.</p>
            <span className="relative mt-6 font-bold underline decoration-2 underline-offset-4 group-hover:decoration-4">Browse leagues</span>
          </Link>
          <Link href="/?kind=tournament#find" className="group relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#ffe08a] via-[#ffc22e] to-[#b97c00] text-night p-8 sm:p-10 min-h-[380px] flex flex-col justify-end">
            <Crest height={260} className="absolute -right-6 -top-6 w-auto h-[260px] opacity-25 rotate-12 group-hover:opacity-35 transition-opacity" />
            <h3 className="relative font-display font-black italic text-7xl sm:text-8xl leading-[.85]">Tournaments</h3>
            <p className="relative mt-4 text-lg max-w-md">Weekend brackets with rings on the line. Register your team, follow the bracket live, and see who takes home the hardware.</p>
            <span className="relative mt-6 inline-block w-fit rounded-full bg-night text-white font-bold px-6 py-3 group-hover:bg-royal transition-colors">See upcoming tournaments</span>
          </Link>
        </div>
        <p className="mt-6 text-white/60">Just want to play? <Link href="/?kind=pickup#find" className="font-semibold text-white underline underline-offset-4 hover:text-gold">Find a pickup game</Link>.</p>
      </section>

      {/* Stats */}
      <section className="relative overflow-hidden border-y hairline bg-[radial-gradient(70%_80%_at_100%_50%,rgba(22,54,214,.35),transparent)]">
        <div className="max-w-6xl mx-auto px-5 py-28 grid gap-14 lg:grid-cols-[auto_1fr] items-center">
          <div className="hidden lg:block"><HeroCard /></div>
          <div>
            <h2 className="font-display font-black italic text-5xl sm:text-7xl leading-[.9]">Your numbers travel with you</h2>
            <p className="mt-6 text-lg text-white/65 max-w-lg leading-relaxed">Play Tuesdays in one Diamond HQ league and Sundays in another? Every season lands on the same profile, so your career line is one link away.</p>
            <div className="mt-10 glass rounded-[28px] border border-white/10 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b hairline">
              <div><p className="font-display font-extrabold text-2xl">Mike Russo #24</p><p className="text-sm text-white/50">Shortstop. Bats right.</p></div>
              <p className="font-display font-black text-5xl gold-metal">.413</p>
            </div>
            <table className="w-full text-left tabular-nums">
              <caption className="sr-only">Example career stats</caption>
              <thead className="text-white/40 text-sm"><tr>{["Season", "League", "G", "AVG", "HR", "RBI"].map((h) => <th key={h} scope="col" className="px-6 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody>
                {[["2026", "Demo League", 18, ".438", 12, 41], ["2026", "Sunday Doubles", 14, ".391", 6, 22], ["2025", "Demo League", 20, ".402", 9, 37]].map((r, i) => (
                  <tr key={i} className="border-t hairline">{r.map((c, j) => <td key={j} className={`px-6 py-3.5 ${j === 3 ? "text-gold font-bold" : "text-white/80"}`}>{c}</td>)}</tr>
                ))}
                <tr className="border-t hairline font-bold bg-white/[.04]"><td className="px-6 py-4">Career</td><td className="px-6 py-4 text-white/60">3 seasons</td><td className="px-6 py-4">52</td><td className="px-6 py-4 text-gold">.413</td><td className="px-6 py-4">27</td><td className="px-6 py-4">100</td></tr>
              </tbody>
            </table>
            </div>
            <Link href="/login?mode=signup" className="mt-9 inline-block rounded-full bg-white text-night font-bold px-8 py-4 hover:bg-gold transition-colors">Create your profile</Link>
          </div>
        </div>
      </section>

      {/* Commissioners */}
      <section className="max-w-6xl mx-auto px-5 py-28 grid gap-10 md:grid-cols-[1.4fr_1fr] items-end">
        <div>
          <h2 className="font-display font-black italic text-5xl sm:text-7xl leading-[.9]">Run a league? Bring it to Diamond HQ.</h2>
          <p className="mt-6 text-lg text-white/65 max-w-xl leading-relaxed">Register your league and it gets its own page at diamondhq.com/your-league in your colors, shows up in search, and keeps every player&apos;s stats for you.</p>
        </div>
        <div className="md:text-right">
          <Link href="/leagues/new" className="inline-block rounded-full bg-gold text-night font-bold text-lg px-9 py-5 shadow-[0_10px_40px_-8px_rgba(255,194,46,.6)] hover:bg-white transition-colors">Register your league</Link>
        </div>
      </section>
    </div>
  );
}
