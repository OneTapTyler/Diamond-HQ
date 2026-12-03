import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase";
import { joinLeague, leaveLeague } from "../leagues/actions";

type P = Promise<{ league: string }>;

// diamondhq.com/123 or diamondhq.com/215softball
async function findLeague(key: string) {
  const supabase = await supabaseServer();
  const q = supabase.from("leagues").select("*");
  const { data } = /^\d+$/.test(key) ? await q.eq("id", key).maybeSingle() : await q.eq("slug", key.toLowerCase()).maybeSingle();
  return data;
}

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const league = await findLeague((await params).league);
  return { title: league ? `${league.name} · Diamond HQ` : "League not found · Diamond HQ" };
}

async function LeagueHome({ params }: { params: P }) {
  const key = (await params).league;
  const league = await findLeague(key);
  if (!league) notFound();

  const supabase = await supabaseServer();
  const [{ count }, { data: { user } }] = await Promise.all([
    supabase.from("league_members").select("*", { count: "exact", head: true }).eq("league_id", league.id),
    supabase.auth.getUser(),
  ]);
  let joined = false;
  if (user) {
    const { data } = await supabase.from("league_members").select("role").eq("league_id", league.id).eq("user_id", user.id).maybeSingle();
    joined = !!data;
  }

  const color = league.primary_color || "#d9622b";
  const path = `/${league.slug ?? league.id}`;
  const initials = league.name.split(/\s+/).map((w: string) => w[0]).join("").slice(0, 3).toUpperCase();

  return (
    <div style={{ ["--league" as string]: color }}>
      <section className="text-white relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${color}, #0b1730 85%)` }}>
        <div className="absolute -right-20 -bottom-28 size-80 rotate-45 border-[24px] border-white/10" />
        <div className="max-w-5xl mx-auto px-4 py-14 relative">
          <Link href="/" className="text-white/60 text-sm hover:text-white">◆ Diamond HQ · Find another league</Link>
          <div className="mt-6 flex items-center gap-5">
            {league.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={league.logo_url} alt="" className="size-20 rounded-2xl bg-white object-contain p-2" />
            ) : (
              <div className="size-20 rounded-2xl bg-white grid place-items-center font-black text-2xl" style={{ color }}>{initials}</div>
            )}
            <div>
              <p className="uppercase tracking-[0.2em] text-white/70 font-bold text-xs">{league.division}</p>
              <h1 className="text-4xl sm:text-5xl font-black leading-tight">{league.name}</h1>
              <p className="text-white/70">{league.city}, {league.state} · <span className="font-mono text-sm">diamondhq.com{path}</span></p>
            </div>
          </div>
        </div>
      </section>

      <nav className="bg-white border-b border-navy/10">
        <div className="max-w-5xl mx-auto px-4 flex gap-6 text-sm font-bold overflow-x-auto">
          {["Home", "Teams", "Schedule", "Standings", "Stats"].map((t, i) => (
            <span key={t} className={`py-4 whitespace-nowrap ${i === 0 ? "border-b-4" : "text-navy/40"}`} style={i === 0 ? { borderColor: color } : undefined}>
              {t}{i > 0 && <span className="ml-1 text-[10px] font-semibold">soon</span>}
            </span>
          ))}
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 py-10 grid gap-6 md:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <div className="rounded-2xl bg-white p-6 ring-1 ring-navy/10">
            <h2 className="font-black text-xl">About the league</h2>
            <p className="mt-2 text-navy/80 whitespace-pre-line">{league.description || "No description yet."}</p>
            <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-navy/50 font-semibold">Game nights</dt><dd className="font-bold">{league.game_nights || "TBA"}</dd></div>
              <div><dt className="text-navy/50 font-semibold">Location</dt><dd className="font-bold">{league.city}, {league.state} {league.zip}</dd></div>
            </dl>
          </div>
          {league.contact_email && (
            <div className="rounded-2xl bg-white p-6 ring-1 ring-navy/10">
              <h2 className="font-black text-xl">Contact the commissioner</h2>
              <a className="mt-2 inline-block font-bold underline" style={{ color }} href={`mailto:${league.contact_email}`}>{league.contact_email}</a>
            </div>
          )}
        </div>

        <aside className="rounded-2xl bg-white p-6 ring-1 ring-navy/10 h-fit text-center">
          <p className="text-5xl font-black" style={{ color }}>{count ?? 0}</p>
          <p className="text-navy/60 text-sm">players in the league</p>
          {joined ? (
            <form action={leaveLeague} className="mt-5">
              <input type="hidden" name="league_id" value={league.id} />
              <input type="hidden" name="path" value={path} />
              <p className="font-bold text-grass mb-3">✓ You&apos;re in this league</p>
              <button className="text-sm text-navy/60 underline">Leave league</button>
            </form>
          ) : (
            <form action={joinLeague} className="mt-5">
              <input type="hidden" name="league_id" value={league.id} />
              <input type="hidden" name="path" value={path} />
              <button className="w-full rounded-full text-white py-3 font-black hover:brightness-110" style={{ background: color }}>
                {user ? "Join this league" : "Log in to join"}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}

export default function LeaguePage({ params }: { params: P }) {
  return <Suspense fallback={<p className="p-10">Loading…</p>}><LeagueHome params={params} /></Suspense>;
}
