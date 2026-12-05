import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase";
import { decideRequest } from "@/app/leagues/actions";

export const metadata: Metadata = { title: "Player requests | Diamond HQ" };

type Req = { id: number; user_id: string; status: string; created_at: string; league: { name: string; slug: string | null; id: number } | null; team: { name: string } | null };

async function Requests() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/requests");
  const { data } = await supabase.from("team_requests")
    .select("id, user_id, status, created_at, league:leagues(id, name, slug), team:league_teams(name)")
    .order("created_at", { ascending: false }).limit(100);
  const all = (data ?? []) as unknown as Req[];
  const toDecide = all.filter((r) => r.status === "pending" && r.user_id !== user.id);
  const mine = all.filter((r) => r.user_id === user.id).slice(0, 10);
  const ids = [...new Set(toDecide.map((r) => r.user_id))];
  const { data: profiles } = await supabase.from("profiles").select("id, display_name, jersey_number, position").in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const who = (id: string) => (profiles ?? []).find((p) => p.id === id);

  return (
    <>
      <h2 className="mt-10 font-display font-extrabold text-3xl">Waiting for you</h2>
      {toDecide.length ? (
        <ul className="mt-4 space-y-3">
          {toDecide.map((r) => {
            const p = who(r.user_id);
            return (
              <li key={r.id} className="rounded-2xl glass border border-white/15 p-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
                <div>
                  <p className="font-display font-extrabold text-2xl"><Link href={`/players/${r.user_id}`} className="hover:text-gold">{p?.display_name ?? "New player"}</Link>{p?.jersey_number && <span className="text-white/50"> #{p.jersey_number}</span>}</p>
                  <p className="text-white/60">Wants to play for <b className="text-white">{r.team?.name}</b> in {r.league?.name}{p?.position ? `. ${p.position}.` : "."}</p>
                </div>
                <div className="flex gap-2">
                  {(["yes", "no"] as const).map((a) => (
                    <form key={a} action={decideRequest}>
                      <input type="hidden" name="request_id" value={r.id} /><input type="hidden" name="approve" value={a} /><input type="hidden" name="path" value="/requests" />
                      <button className={`rounded-xl px-5 py-3 font-bold ${a === "yes" ? "bg-gold text-night hover:bg-white" : "bg-white/10 hover:bg-white/20"}`}>{a === "yes" ? "Approve" : "Decline"}</button>
                    </form>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      ) : <p className="mt-4 text-white/60">No players are waiting on you.</p>}

      {mine.length > 0 && (
        <>
          <h2 className="mt-12 font-display font-extrabold text-3xl">Your requests</h2>
          <ul className="mt-4 divide-y divide-white/10 rounded-2xl border border-white/10">
            {mine.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 px-5 py-4">
                <span><Link href={`/${r.league?.slug ?? r.league?.id}`} className="font-semibold hover:text-gold">{r.team?.name}</Link> <span className="text-white/50">in {r.league?.name}</span></span>
                <span className={`rounded-full px-3 py-1 text-sm font-bold ${r.status === "approved" ? "bg-gold text-night" : r.status === "declined" ? "bg-cardinal" : "bg-white/10"}`}>{r.status === "pending" ? "Waiting" : r.status === "approved" ? "Approved" : "Declined"}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

export default function RequestsPage() {
  return (
    <div className="bg-night text-white min-h-screen">
      <div className="max-w-4xl mx-auto px-5 pt-32 pb-24">
        <h1 className="font-display font-black italic text-5xl sm:text-6xl leading-none">Player requests</h1>
        <p className="mt-3 text-white/60">Players who picked your team when they joined the league. Approving adds them to your roster.</p>
        <Suspense fallback={<div className="mt-8 h-64 rounded-3xl bg-white/5" />}><Requests /></Suspense>
      </div>
    </div>
  );
}
