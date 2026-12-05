import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase";
import { addManager, removeManager, grantPass, revokePass } from "@/app/manage/actions";

type P = Promise<{ league: string }>;
type SP = Promise<{ error?: string; notice?: string }>;

export const metadata: Metadata = { title: "Managers and book access | Diamond HQ" };

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });

function EmailForm({ action, teamId, path, button, placeholder }: { action: (fd: FormData) => Promise<void>; teamId: number; path: string; button: string; placeholder: string }) {
  return (
    <form action={action} className="mt-3 flex flex-col sm:flex-row gap-2">
      <input type="hidden" name="team_id" value={teamId} /><input type="hidden" name="path" value={path} />
      <label className="flex-1"><span className="sr-only">{placeholder}</span>
        <input type="email" name="email" required placeholder={placeholder} className="w-full rounded-xl bg-night border border-white/20 px-4 py-3" /></label>
      <button className="rounded-xl bg-gold text-night font-bold px-5 py-3 hover:bg-white">{button}</button>
    </form>
  );
}

async function Manage({ params, searchParams }: { params: P; searchParams: SP }) {
  const key = (await params).league;
  const sp = await searchParams;
  const supabase = await supabaseServer();
  const q = supabase.from("leagues").select("id, name, slug, commissioner_id");
  const { data: league } = /^\d+$/.test(key) ? await q.eq("id", key).maybeSingle() : await q.eq("slug", key.toLowerCase()).maybeSingle();
  if (!league) notFound();
  const leaguePath = `/${league.slug ?? league.id}`;
  const path = `${leaguePath}/manage`;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(path)}`);

  const [{ data: runs }, { data: teams }] = await Promise.all([
    supabase.rpc("can_run_league", { lid: league.id }),
    supabase.from("league_teams").select("id, name").eq("league_id", league.id).order("name"),
  ]);
  const ids = (teams ?? []).map((t) => t.id as number);
  const [{ data: managers }, { data: passes }] = await Promise.all([
    supabase.from("team_managers").select("team_id, user_id").in("team_id", ids.length ? ids : [0]),
    supabase.from("book_passes").select("id, team_id, user_id").in("team_id", ids.length ? ids : [0]).eq("pass_date", today()),
  ]);
  const people = [...new Set([...(managers ?? []).map((m) => m.user_id), ...(passes ?? []).map((p) => p.user_id), league.commissioner_id].filter(Boolean))] as string[];
  const { data: profiles } = await supabase.from("profiles").select("id, display_name").in("id", people.length ? people : ["00000000-0000-0000-0000-000000000000"]);
  const nameOf = (id: string) => (profiles ?? []).find((p) => p.id === id)?.display_name ?? "Player without a profile name";
  const myTeams = new Set((managers ?? []).filter((m) => m.user_id === user.id).map((m) => m.team_id as number));
  const visible = (teams ?? []).filter((t) => runs || myTeams.has(t.id));
  if (!visible.length) return <p className="mt-8 text-white/70">Only the commissioner and team managers of {league.name} can open this page. <Link href={leaguePath} className="underline">Back to the league</Link></p>;

  return (
    <>
      <p className="mt-2 text-white/60">{league.name}. Commissioner: {league.commissioner_id ? nameOf(league.commissioner_id) : "not chosen yet"}.</p>
      <p className="mt-1 text-white/60">Only a team’s managers (up to 3), people they give a day pass, and the commissioner can keep that team’s book.</p>
      <Link href={leaguePath} className="mt-2 inline-block text-sm font-semibold underline">Back to the league</Link>
      {sp.error && <p role="alert" className="mt-5 rounded-2xl bg-cardinal/20 border border-cardinal px-5 py-3 font-semibold">{sp.error}</p>}
      {sp.notice && <p role="status" className="mt-5 rounded-2xl bg-white/10 border border-white/20 px-5 py-3 font-semibold">{sp.notice}</p>}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {visible.map((t) => {
          const mgrs = (managers ?? []).filter((m) => m.team_id === t.id);
          const todays = (passes ?? []).filter((p) => p.team_id === t.id);
          return (
            <section key={t.id} className="rounded-3xl glass border border-white/15 p-5" aria-labelledby={`team-${t.id}`}>
              <h2 id={`team-${t.id}`} className="font-display font-extrabold text-3xl">{t.name}</h2>

              <h3 className="mt-4 text-sm font-bold uppercase tracking-wider text-white/50">Managers ({mgrs.length} of 3)</h3>
              <ul className="mt-2 space-y-1.5">
                {mgrs.length ? mgrs.map((m) => (
                  <li key={m.user_id} className="flex items-center justify-between gap-3">
                    <span className="font-semibold">{nameOf(m.user_id)}</span>
                    {runs && <form action={removeManager}><input type="hidden" name="team_id" value={t.id} /><input type="hidden" name="user_id" value={m.user_id} /><input type="hidden" name="path" value={path} />
                      <button className="text-sm text-white/60 underline hover:text-white">Remove</button></form>}
                  </li>
                )) : <li className="text-white/55">No managers yet.</li>}
              </ul>
              {runs && mgrs.length < 3 && <EmailForm action={addManager} teamId={t.id} path={path} button="Add manager" placeholder="Their Diamond HQ email" />}

              <h3 className="mt-6 text-sm font-bold uppercase tracking-wider text-white/50">Day passes for today</h3>
              <ul className="mt-2 space-y-1.5">
                {todays.length ? todays.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3">
                    <span className="font-semibold">{nameOf(p.user_id)} <span className="font-normal text-white/50">until midnight</span></span>
                    <form action={revokePass}><input type="hidden" name="pass_id" value={p.id} /><input type="hidden" name="path" value={path} />
                      <button className="text-sm text-white/60 underline hover:text-white">Take back</button></form>
                  </li>
                )) : <li className="text-white/55">Nobody else can keep this book today.</li>}
              </ul>
              <EmailForm action={grantPass} teamId={t.id} path={path} button="Give day pass" placeholder="Who keeps the book today?" />
            </section>
          );
        })}
      </div>
    </>
  );
}

export default function ManagePage({ params, searchParams }: { params: P; searchParams: SP }) {
  return (
    <div className="bg-night text-white min-h-screen">
      <div className="max-w-5xl mx-auto px-5 pt-32 pb-24">
        <h1 className="font-display font-black italic text-5xl sm:text-6xl leading-none">Managers and book access</h1>
        <Suspense fallback={<div className="mt-8 h-64 rounded-3xl bg-white/5" />}><Manage params={params} searchParams={searchParams} /></Suspense>
      </div>
    </div>
  );
}
