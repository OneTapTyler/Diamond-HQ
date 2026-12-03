import { Suspense } from "react";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase";
import { lookupZip } from "@/lib/geo";
import Finder from "./components/Finder";
import HeroCard from "./components/HeroCard";
import StadiumLights from "./components/StadiumLights";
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
  if (!results.length) return <Empty title={`No Diamond HQ leagues ${where} yet.`} body={byName ? "Check the spelling, or search by zip code instead." : "Slide the distance further, or bring your own league onto Diamond HQ."} cta />;
  return (
    <div className="pt-12">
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

const FORMATS = [
  { kind: "league", title: "Leagues", body: "Full seasons on weeknights and weekends. Rosters, box scores, standings and leaders, all kept for you.", tone: "from-[#2f5bff] to-[#0e1f7a]", text: "text-white" },
  { kind: "tournament", title: "Tournaments", body: "Weekend brackets with rings on the line. Register a team, follow the bracket, see who took it home.", tone: "from-[#ffd75e] to-[#c98a00]", text: "text-night" },
  { kind: "pickup", title: "Pickup games", body: "No team needed. Sign up for an open game, show up with a glove, get picked on the field.", tone: "from-[#ff4a5a] to-[#9e1020]", text: "text-white" },
];

export default function Home({ searchParams }: { searchParams: SP }) {
  return (
    <div className="bg-night text-white">
      {/* Hero: night game under the lights */}
      <section className="relative overflow-hidden grain">
        <div className="absolute inset-0 bg-[radial-gradient(90%_60%_at_50%_-10%,#1b3dd6_0%,#0b1550_45%,#060a1f_80%)]" aria-hidden="true" />
        <StadiumLights />
        <div className="relative max-w-6xl mx-auto px-5 pt-36 pb-16 grid gap-14 lg:grid-cols-[1.2fr_1fr] items-center">
          <div>
            <h1 className="font-display font-black text-[clamp(3.8rem,9vw,8rem)] leading-[.84] metal">Where league softball lives.</h1>
            <p className="mt-7 text-xl text-white/70 max-w-xl leading-relaxed">
              Diamond HQ runs the rosters, box scores and standings for its member leagues, tournaments and pickup games. Find one near you, make your player profile, and every at-bat goes on your record.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="#find" className="rounded-full bg-gold text-night font-bold px-8 py-4 shadow-[0_10px_40px_-8px_rgba(255,194,46,.6)] hover:bg-white transition-colors">Find a league</Link>
              <Link href="/leagues/new" className="rounded-full border border-white/25 font-bold px-8 py-4 hover:border-white hover:bg-white/5 transition">Register your league</Link>
            </div>
          </div>
          <div className="hidden md:flex justify-center lg:justify-end"><HeroCard /></div>
        </div>

        <div id="find" className="relative max-w-6xl mx-auto px-5 pb-24 scroll-mt-6">
          <Suspense fallback={<div className="h-72 rounded-[28px] glass" />}><FinderBox searchParams={searchParams} /></Suspense>
          <div id="results" className="scroll-mt-6">
            <Suspense fallback={<p className="pt-10 text-white/60">Finding leagues…</p>}><Results searchParams={searchParams} /></Suspense>
          </div>
        </div>
      </section>

      {/* How it works: a real sequence */}
      <section className="border-t hairline">
        <div className="max-w-6xl mx-auto px-5 py-28">
          <h2 className="font-display font-black text-5xl sm:text-7xl leading-[.9] max-w-3xl">From the couch to the lineup card in three steps</h2>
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
        <h2 className="font-display font-black text-5xl sm:text-7xl leading-[.9]">Three ways to play</h2>
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {FORMATS.map((f) => (
            <Link key={f.kind} href={`/?kind=${f.kind}#find`}
              className={`group relative overflow-hidden rounded-[28px] bg-gradient-to-br ${f.tone} ${f.text} p-8 min-h-[340px] flex flex-col justify-end`}>
              <span aria-hidden="true" className="absolute -right-6 -top-10 font-display font-black text-[11rem] leading-none opacity-15 group-hover:opacity-25 transition-opacity">{f.title[0]}</span>
              <h3 className="relative font-display font-black text-6xl leading-none">{f.title}</h3>
              <p className="relative mt-4 text-lg opacity-85">{f.body}</p>
              <span className="relative mt-6 font-bold underline decoration-2 underline-offset-4 group-hover:decoration-4">Browse {f.title.toLowerCase()}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="relative overflow-hidden border-y hairline bg-[radial-gradient(70%_80%_at_100%_50%,rgba(22,54,214,.35),transparent)]">
        <div className="max-w-6xl mx-auto px-5 py-28 grid gap-14 lg:grid-cols-[1fr_1.15fr] items-center">
          <div>
            <h2 className="font-display font-black text-5xl sm:text-7xl leading-[.9]">Your numbers travel with you</h2>
            <p className="mt-6 text-lg text-white/65 max-w-lg leading-relaxed">Play Tuesdays in one Diamond HQ league and Sundays in another? Every season lands on the same profile, so your career line is one link away.</p>
            <Link href="/login?mode=signup" className="mt-9 inline-block rounded-full bg-white text-night font-bold px-8 py-4 hover:bg-gold transition-colors">Create your profile</Link>
          </div>
          <div className="glass rounded-[28px] border border-white/10 overflow-hidden">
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
        </div>
      </section>

      {/* Commissioners */}
      <section className="max-w-6xl mx-auto px-5 py-28 grid gap-10 md:grid-cols-[1.4fr_1fr] items-end">
        <div>
          <h2 className="font-display font-black text-5xl sm:text-7xl leading-[.9]">Run a league? Bring it to Diamond HQ.</h2>
          <p className="mt-6 text-lg text-white/65 max-w-xl leading-relaxed">Register your league and it gets its own page at diamondhq.com/your-league in your colors, shows up in search, and keeps every player&apos;s stats for you.</p>
        </div>
        <div className="md:text-right">
          <Link href="/leagues/new" className="inline-block rounded-full bg-gold text-night font-bold text-lg px-9 py-5 shadow-[0_10px_40px_-8px_rgba(255,194,46,.6)] hover:bg-white transition-colors">Register your league</Link>
        </div>
      </section>
    </div>
  );
}
