import { Suspense } from "react";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase";
import { lookupZip } from "@/lib/geo";
import Finder from "./components/Finder";
import PlayerCard from "./components/PlayerCard";
import ResultCard, { type SearchResult } from "./components/ResultCard";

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
  if (!results.length) {
    return <Empty title={`Nothing ${where} yet.`} body={byName ? "Try a shorter name or a town." : "Slide the distance further, or list your own league so players can find it."} cta />;
  }
  return (
    <div>
      <h2 className="font-display font-extrabold text-4xl">{results.length} {results.length === 1 ? "result" : "results"} {where}</h2>
      <div className="mt-6 grid gap-4">{results.map((r) => <ResultCard key={r.id} r={r} />)}</div>
    </div>
  );
}

function Empty({ title, body, cta }: { title: string; body: string; cta?: boolean }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-ink/15 p-8 text-center">
      <p className="font-display font-extrabold text-3xl">{title}</p>
      <p className="mt-2 text-ink/60">{body}</p>
      {cta && <Link href="/leagues/new" className="mt-5 inline-block rounded-full bg-ink text-white font-bold px-6 py-3">List your league</Link>}
    </div>
  );
}

const WAYS = [
  { kind: "league", title: "Leagues", body: "Weeknight and weekend seasons. Find one near you, join the roster, and your season stats build week by week.", bg: "bg-royal", fg: "text-white" },
  { kind: "tournament", title: "Tournaments", body: "One-weekend brackets with rings and bragging rights on the line. See dates, divisions and who's entered.", bg: "bg-gold", fg: "text-ink" },
  { kind: "pickup", title: "Pickup games", body: "No team needed. Show up with a glove, get picked, and play. Great for staying sharp in the off weeks.", bg: "bg-cardinal", fg: "text-white" },
];

export default function Home({ searchParams }: { searchParams: SP }) {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-royal text-white">
        <svg className="absolute -right-40 top-10 w-[760px] text-white/[.07]" viewBox="0 0 400 400" aria-hidden="true">
          <rect x="80" y="80" width="240" height="240" transform="rotate(45 200 200)" fill="none" stroke="currentColor" strokeWidth="6" />
          <circle cx="200" cy="200" r="150" fill="none" stroke="currentColor" strokeWidth="3" />
          {[[200, 30], [370, 200], [200, 370], [30, 200]].map(([x, y]) => <rect key={`${x}${y}`} x={x - 9} y={y - 9} width="18" height="18" fill="currentColor" transform={`rotate(45 ${x} ${y})`} />)}
        </svg>
        <div className="relative max-w-6xl mx-auto px-5 pt-28 sm:pt-32 pb-32 sm:pb-40 grid gap-12 lg:grid-cols-[1.25fr_1fr] items-center">
          <div>
            <h1 className="font-display font-black text-[clamp(3.6rem,9vw,7.5rem)] leading-[.86]">
              Find your league.<br />Own your stats.
            </h1>
            <p className="mt-6 text-xl text-white/80 max-w-xl leading-relaxed">
              Diamond HQ brings men&apos;s softball leagues, tournaments and pickup games into one place. Search near you, join with your player profile, and every hit you get goes on your record.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="#find" className="rounded-full bg-gold text-ink font-bold px-7 py-4 hover:bg-white transition-colors">Find a league near me</Link>
              <Link href="/leagues/new" className="rounded-full ring-2 ring-white/40 font-bold px-7 py-4 hover:ring-white transition">List your league</Link>
            </div>
          </div>
          <div className="hidden md:flex justify-center lg:justify-end"><PlayerCard /></div>
        </div>
      </section>

      {/* Find my league */}
      <section id="find" className="relative z-10 max-w-6xl mx-auto px-5 -mt-24 scroll-mt-6">
        <Suspense fallback={<div className="h-72 rounded-3xl bg-white" />}><FinderBox searchParams={searchParams} /></Suspense>
      </section>
      <section id="results" className="max-w-6xl mx-auto px-5 pt-10 scroll-mt-6">
        <Suspense fallback={<p className="text-ink/60">Finding leagues…</p>}><Results searchParams={searchParams} /></Suspense>
      </section>

      {/* How it works: a real sequence */}
      <section className="max-w-6xl mx-auto px-5 py-24">
        <h2 className="font-display font-black text-5xl sm:text-6xl leading-none max-w-2xl">From the couch to the lineup card in three steps</h2>
        <ol className="mt-12 grid gap-10 md:grid-cols-3">
          {[
            ["Search", "Type your zip code or a league's name. Slide the distance to see what's close, or what's worth the drive."],
            ["Make your profile", "Your name, number, position and how you bat. One profile works for every league you join."],
            ["Join and play", "Tap Join on a league. Your commissioner records the box scores, and your stats show on your profile for anyone to see."],
          ].map(([t, b], i) => (
            <li key={t} className="border-t-4 border-ink pt-5">
              <span className="font-display font-black text-6xl text-royal leading-none">{i + 1}</span>
              <h3 className="mt-3 font-display font-extrabold text-3xl">{t}</h3>
              <p className="mt-2 text-ink/70 leading-relaxed">{b}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Ways to play: full-bleed color bands */}
      <section aria-labelledby="ways">
        <h2 id="ways" className="sr-only">Ways to play</h2>
        {WAYS.map((w) => (
          <Link key={w.kind} href={`/?kind=${w.kind}#find`} className={`group block ${w.bg} ${w.fg}`}>
            <div className="max-w-6xl mx-auto px-5 py-12 sm:py-14 grid sm:grid-cols-[1fr_1.2fr_auto] gap-4 sm:gap-10 items-center">
              <h3 className="font-display font-black text-6xl sm:text-8xl leading-none">{w.title}</h3>
              <p className="text-lg opacity-85 max-w-md">{w.body}</p>
              <span className="font-bold underline decoration-2 underline-offset-4 group-hover:decoration-4">Browse {w.title.toLowerCase()}</span>
            </div>
          </Link>
        ))}
      </section>

      {/* Stats showcase */}
      <section className="bg-ink text-white">
        <div className="max-w-6xl mx-auto px-5 py-24 grid gap-12 lg:grid-cols-2 items-center">
          <div>
            <h2 className="font-display font-black text-5xl sm:text-6xl leading-[.95]">Your numbers follow you from league to league</h2>
            <p className="mt-5 text-lg text-white/70 max-w-lg leading-relaxed">
              Play Tuesdays in one league and Sundays in another? Every season lands on the same profile, so your career line is always one link away.
            </p>
            <Link href="/login?mode=signup" className="mt-8 inline-block rounded-full bg-gold text-ink font-bold px-7 py-4 hover:bg-white transition-colors">Create your profile</Link>
          </div>
          <div className="overflow-x-auto rounded-2xl ring-1 ring-white/10">
            <table className="w-full text-left tabular-nums">
              <caption className="sr-only">Example career stats</caption>
              <thead className="bg-white/5 text-white/50 text-sm">
                <tr>{["Season", "League", "G", "AVG", "HR", "RBI"].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {[["2026", "Neshaminy Valley", 18, ".438", 12, 41], ["2026", "Schuylkill Sunday", 14, ".391", 6, 22], ["2025", "Neshaminy Valley", 20, ".402", 9, 37]].map((r, i) => (
                  <tr key={i}>{r.map((c, j) => <td key={j} className={`px-4 py-3 ${j === 3 ? "text-gold font-bold" : ""}`}>{c}</td>)}</tr>
                ))}
                <tr className="bg-royal/40 font-bold"><td className="px-4 py-3">Career</td><td className="px-4 py-3">3 seasons</td><td className="px-4 py-3">52</td><td className="px-4 py-3 text-gold">.413</td><td className="px-4 py-3">27</td><td className="px-4 py-3">100</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Commissioners */}
      <section className="max-w-6xl mx-auto px-5 py-24 grid gap-8 md:grid-cols-[1.3fr_1fr] items-end">
        <div>
          <h2 className="font-display font-black text-5xl sm:text-6xl leading-[.95]">Run a league? Give it a home.</h2>
          <p className="mt-4 text-lg text-ink/70 max-w-xl">Get your own page at diamondhq.com/your-league in your league&apos;s colors. Players nearby find you in search, join in a tap, and you keep the stats.</p>
        </div>
        <div className="md:text-right">
          <Link href="/leagues/new" className="inline-block rounded-full bg-cardinal text-white font-bold text-lg px-8 py-4 hover:bg-[#c81d2e] transition-colors">List your league free</Link>
        </div>
      </section>
    </>
  );
}
