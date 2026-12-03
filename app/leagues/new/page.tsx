import { Suspense } from "react";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase";
import { createLeague } from "../actions";

type SP = Promise<{ error?: string }>;
const input = "w-full rounded-xl bg-white px-4 py-3 ring-1 ring-navy/15 outline-none focus:ring-2 focus:ring-clay";

async function LeagueForm({ searchParams }: { searchParams: SP }) {
  const user = await currentUser();
  if (!user) redirect("/login?next=/leagues/new");
  const { error } = await searchParams;
  return (
    <form action={createLeague} className="rounded-2xl bg-white p-6 sm:p-8 ring-1 ring-navy/10 space-y-4">
      {error && <p className="rounded-xl bg-red-50 text-red-700 px-4 py-3">{error}</p>}
      <label className="block"><span className="font-semibold text-sm">League name</span>
        <input name="name" required className={input} placeholder="e.g. 215 Softball" /></label>
      <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
        <label className="block"><span className="font-semibold text-sm">Your league&apos;s web address</span>
          <div className="flex items-center rounded-xl bg-white ring-1 ring-navy/15 focus-within:ring-2 focus-within:ring-clay">
            <span className="pl-4 text-navy/50 font-mono text-sm">diamondhq.com/</span>
            <input name="slug" required pattern="[a-zA-Z0-9-]{3,40}" className="flex-1 bg-transparent py-3 pr-4 outline-none font-mono" placeholder="215softball" />
          </div></label>
        <label className="block"><span className="font-semibold text-sm">League color</span>
          <input name="primary_color" type="color" defaultValue="#d9622b" className="h-[50px] w-full rounded-xl ring-1 ring-navy/15 bg-white px-1" /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="font-semibold text-sm">Zip code where you play</span>
          <input name="zip" required inputMode="numeric" maxLength={5} className={input} placeholder="19148" /></label>
        <label className="block"><span className="font-semibold text-sm">Game nights</span>
          <input name="game_nights" className={input} placeholder="Tue & Thu" /></label>
      </div>
      <label className="block"><span className="font-semibold text-sm">Division</span>
        <select name="division" className={input} defaultValue="Men's Slowpitch">
          <option>Men&apos;s Slowpitch</option><option>Men&apos;s Fastpitch</option><option>Men&apos;s Modified</option><option>Men&apos;s 40+</option>
        </select></label>
      <label className="block"><span className="font-semibold text-sm">About your league</span>
        <textarea name="description" rows={3} className={input} placeholder="Number of teams, skill level, fields, fees…" /></label>
      <label className="block"><span className="font-semibold text-sm">Contact email</span>
        <input name="contact_email" type="email" defaultValue={user.email ?? ""} className={input} /></label>
      <button className="w-full rounded-full bg-clay text-white py-4 text-lg font-black">Put my league on Diamond HQ</button>
    </form>
  );
}

export default function NewLeague({ searchParams }: { searchParams: SP }) {
  return (
    <div className="max-w-2xl mx-auto px-4 py-14">
      <h1 className="text-4xl font-black">Sign up your league</h1>
      <p className="mt-2 mb-8 text-navy/70">Players searching near your zip code will find you and can join right away.</p>
      <Suspense fallback={null}><LeagueForm searchParams={searchParams} /></Suspense>
    </div>
  );
}
