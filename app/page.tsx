import { Suspense } from "react";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase";
import { lookupZip } from "@/lib/geo";
import LeagueCard, { type NearbyLeague } from "./components/LeagueCard";

type SP = Promise<{ zip?: string; miles?: string }>;

async function SearchBox({ searchParams }: { searchParams: SP }) {
  const { zip = "", miles = "25" } = await searchParams;
  return (
    <form action="/" className="mt-8 flex flex-col sm:flex-row gap-3 max-w-xl">
      <input name="zip" defaultValue={zip} inputMode="numeric" maxLength={5} placeholder="Enter your zip code"
        className="flex-1 rounded-full bg-white text-navy px-6 py-4 text-lg font-semibold outline-none ring-2 ring-transparent focus:ring-clay" />
      <select name="miles" defaultValue={miles}
        className="rounded-full bg-white text-navy px-5 py-4 font-semibold outline-none">
        {[10, 25, 50, 100].map((m) => <option key={m} value={m}>Within {m} mi</option>)}
      </select>
      <button className="rounded-full bg-clay px-8 py-4 text-lg font-black text-white hover:brightness-110">
        Find leagues
      </button>
    </form>
  );
}

async function Results({ searchParams }: { searchParams: SP }) {
  const { zip, miles = "25" } = await searchParams;
  if (!zip) return null;

  const place = lookupZip(zip);
  if (!place) {
    return <p className="text-center text-navy/70">We couldn&apos;t find zip code “{zip}”. Check it and try again.</p>;
  }

  const supabase = await supabaseServer();
  const { data, error } = await supabase.rpc("nearby_leagues", {
    lat: place.latitude, lng: place.longitude, max_miles: Number(miles) || 25,
  });
  if (error) return <p className="text-center text-red-700">Something went wrong: {error.message}</p>;

  const leagues = (data ?? []) as NearbyLeague[];
  return (
    <section>
      <h2 className="text-2xl font-black">
        {leagues.length ? `${leagues.length} league${leagues.length > 1 ? "s" : ""} near ${place.city}, ${place.state}` : `No leagues within ${miles} miles of ${place.city}, ${place.state} yet`}
      </h2>
      {leagues.length ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {leagues.map((l) => <LeagueCard key={l.id} league={l} />)}
        </div>
      ) : (
        <p className="mt-3 text-navy/70">
          Try a bigger distance, or <Link href="/leagues/new" className="text-clay font-bold underline">put your league on the map</Link>.
        </p>
      )}
    </section>
  );
}

export default function Home({ searchParams }: { searchParams: SP }) {
  return (
    <>
      <section className="bg-navy text-chalk relative overflow-hidden">
        <div className="absolute -right-24 -top-24 size-96 rotate-45 border-[28px] border-clay/20" />
        <div className="max-w-5xl mx-auto px-4 py-20 relative">
          <p className="uppercase tracking-[0.2em] text-clay font-bold text-sm">Men&apos;s softball, all in one place</p>
          <h1 className="mt-3 text-5xl sm:text-6xl font-black leading-[1.05]">Find your league.<br />Get in the game.</h1>
          <p className="mt-5 text-chalk/70 text-lg max-w-xl">
            Type your zip code to see the closest men&apos;s softball leagues, then join with one tap.
          </p>
          <Suspense fallback={<div className="mt-8 h-16" />}>
            <SearchBox searchParams={searchParams} />
          </Suspense>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 py-12">
        <Suspense fallback={<p className="text-navy/60">Finding leagues…</p>}>
          <Results searchParams={searchParams} />
        </Suspense>

        <section className="mt-16 grid gap-6 sm:grid-cols-3">
          {[
            ["1", "Search", "Enter your zip code to see leagues near you, closest first."],
            ["2", "Join", "Create a free account and join your league in one tap."],
            ["3", "Run your league", "Commissioners sign their league up so players can find it."],
          ].map(([n, t, d]) => (
            <div key={n} className="rounded-2xl bg-white p-6 ring-1 ring-navy/10">
              <span className="text-clay font-black text-3xl">{n}</span>
              <h3 className="mt-2 font-bold text-lg">{t}</h3>
              <p className="text-navy/70 text-sm mt-1">{d}</p>
            </div>
          ))}
        </section>

        <section className="mt-12 rounded-3xl bg-clay text-white p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black">Run a league?</h2>
            <p className="text-white/85">Put it on Diamond HQ so players nearby can find you.</p>
          </div>
          <Link href="/leagues/new" className="rounded-full bg-navy px-6 py-3 font-bold hover:brightness-125">Sign up your league</Link>
        </section>
      </div>
    </>
  );
}
