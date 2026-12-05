import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase";
import { avg } from "@/lib/stats";
import { Crest } from "../components/Logo";
import { joinLeague, leaveLeague, cancelRequest, saveRules } from "../leagues/actions";

type P = Promise<{ league: string }>;
type SP = Promise<{ tab?: string; team?: string; join?: string; saved?: string }>;
type Team = { id: number; name: string; division: string | null; wins: number; losses: number; runs_for: number; runs_against: number };
type Game = { id: number; game_date: string; game_time: string | null; field: string | null; home_team_id: number; away_team_id: number; home_score: number | null; away_score: number | null; note: string | null; status?: string };
type Player = { id: number; team_id: number | null; name: string; number: string | null; position: string | null; at_bats: number; hits: number; doubles: number; triples: number; home_runs: number; rbi: number; runs: number; walks: number };
type Park = { name: string; address: string; fields?: string[] };

const TABS = [["home", "Home"], ["standings", "Standings"], ["schedule", "Schedule"], ["teams", "Teams"], ["stats", "Stats"], ["fields", "Fields"], ["rules", "Rules"]] as const;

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

const pct = (t: Team) => (t.wins + t.losses ? (t.wins / (t.wins + t.losses)).toFixed(3).replace(/^0/, "") : ".000");
const fmtDate = (d: string, opts: Intl.DateTimeFormatOptions) => new Date(d + "T12:00:00").toLocaleDateString("en-US", opts);
const byDivision = (teams: Team[]) => {
  const m = new Map<string, Team[]>();
  for (const t of teams) { const k = t.division || "League"; m.set(k, [...(m.get(k) ?? []), t]); }
  for (const list of m.values()) list.sort((a, b) => b.wins / Math.max(1, b.wins + b.losses) - a.wins / Math.max(1, a.wins + a.losses) || (b.runs_for - b.runs_against) - (a.runs_for - a.runs_against));
  return [...m.entries()];
};

function StandingsTable({ name, teams, color, compact }: { name: string; teams: Team[]; color: string; compact?: boolean }) {
  const lead = teams[0];
  const gb = (t: Team) => { const g = ((lead.wins - t.wins) + (t.losses - lead.losses)) / 2; return g === 0 ? "–" : g.toFixed(1).replace(/\.0$/, ""); };
  return (
    <div className="rounded-xl bg-white text-ink border border-ink/10 overflow-hidden">
      <h3 className="px-4 py-3 font-display font-extrabold text-lg border-b-4" style={{ borderColor: color }}>{name}</h3>
      <table className="w-full text-sm tabular-nums">
        <thead className="text-ink/50 text-xs"><tr>
          <th scope="col" className="text-left px-4 py-2 font-semibold">Team</th>
          {["W", "L", "PCT", "GB", ...(compact ? [] : ["RF", "RA", "DIFF"])].map((h) => <th key={h} scope="col" className="px-2 py-2 font-semibold text-right">{h}</th>)}
        </tr></thead>
        <tbody>
          {teams.map((t, i) => (
            <tr key={t.id} className="border-t border-ink/5">
              <td className="px-4 py-2.5 font-semibold"><span className="inline-block w-5 text-ink/40">{i + 1}</span>{t.name}</td>
              <td className="px-2 text-right">{t.wins}</td><td className="px-2 text-right">{t.losses}</td>
              <td className="px-2 text-right font-semibold">{pct(t)}</td><td className="px-2 text-right text-ink/60">{gb(t)}</td>
              {!compact && <><td className="px-2 text-right">{t.runs_for}</td><td className="px-2 text-right">{t.runs_against}</td>
                <td className={`px-2 pr-4 text-right font-semibold ${t.runs_for - t.runs_against >= 0 ? "text-green-700" : "text-cardinal"}`}>{t.runs_for - t.runs_against > 0 ? "+" : ""}{t.runs_for - t.runs_against}</td></>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ScheduleList({ games, teamName, path }: { games: Game[]; teamName: (id: number) => string; path?: string }) {
  const days = new Map<string, Game[]>();
  for (const g of games) days.set(g.game_date, [...(days.get(g.game_date) ?? []), g]);
  if (!games.length) return <p className="text-ink/60">No games on the schedule yet.</p>;
  return (
    <div className="space-y-8">
      {[...days.entries()].map(([d, list]) => (
        <section key={d}>
          <h3 className="font-display font-extrabold text-xl">{fmtDate(d, { weekday: "long", month: "long", day: "numeric" })}</h3>
          <ul className="mt-3 divide-y divide-ink/10 rounded-xl bg-white border border-ink/10">
            {list.map((g) => (
              <li key={g.id} className="px-4 py-3 grid gap-1 sm:grid-cols-[1fr_auto] sm:items-center">
                <div>
                  <p className="font-semibold">{teamName(g.away_team_id)} <span className="text-ink/40 font-normal">at</span> {teamName(g.home_team_id)}
                    {g.home_score !== null && <span className="ml-2 tabular-nums">{g.away_score}–{g.home_score}</span>}
                    {g.status === "live" && <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-cardinal px-2 py-0.5 text-xs font-bold text-white align-middle">LIVE</span>}
                    {path && g.status && g.status !== "scheduled" && <Link href={`${path}/book/${g.id}`} className="ml-3 text-sm font-semibold underline">Book</Link>}</p>
                  {g.note && <p className="text-sm text-cardinal">{g.note}</p>}
                </div>
                <p className="text-sm text-ink/60 sm:text-right">{[g.game_time, g.field].filter(Boolean).join(", ") || "Time and field TBA"}<br className="hidden sm:block" /><span className="text-ink/40"> Doubleheader</span></p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function StatsTable({ players, teamName, limit }: { players: Player[]; teamName: (id: number) => string; limit?: number }) {
  const rows = [...players].sort((a, b) => b.hits / Math.max(1, b.at_bats) - a.hits / Math.max(1, a.at_bats)).slice(0, limit);
  if (!rows.length) return <p className="text-ink/60">No stats recorded yet.</p>;
  return (
    <div className="overflow-x-auto rounded-xl bg-white border border-ink/10">
      <table className="w-full text-sm tabular-nums">
        <thead className="text-ink/50 text-xs bg-chalk"><tr>{["Player", "Team", "AB", "H", "2B", "3B", "HR", "RBI", "R", "BB", "AVG"].map((h) => <th key={h} scope="col" className={`px-3 py-2 font-semibold ${h === "Player" || h === "Team" ? "text-left" : "text-right"}`}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id} className="border-t border-ink/5">
              <td className="px-3 py-2.5 font-semibold whitespace-nowrap">{p.name}{p.number && <span className="text-ink/40 font-normal"> #{p.number}</span>}</td>
              <td className="px-3 whitespace-nowrap text-ink/70">{p.team_id ? teamName(p.team_id) : "FA"}</td>
              {[p.at_bats, p.hits, p.doubles, p.triples, p.home_runs, p.rbi, p.runs, p.walks].map((v, i) => <td key={i} className="px-3 text-right">{v}</td>)}
              <td className="px-3 pr-4 text-right font-bold">{avg({ hits: p.hits, at_bats: p.at_bats })}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function LeagueSite({ params, searchParams }: { params: P; searchParams: SP }) {
  const league = await findLeague((await params).league);
  if (!league) notFound();
  const { tab = "home", team: teamParam, join, saved } = await searchParams;
  const supabase = await supabaseServer();
  const [{ data: teams }, { data: games }, { data: players }, { data: members }, { data: { user } }] = await Promise.all([
    supabase.from("league_teams").select("*").eq("league_id", league.id).order("name"),
    supabase.from("league_games").select("*").eq("league_id", league.id).order("game_date").order("game_time", { nullsFirst: false }),
    supabase.from("roster_players").select("*").eq("league_id", league.id),
    supabase.from("league_members").select("user_id, role").eq("league_id", league.id),
    supabase.auth.getUser(),
  ]);
  const T = (teams ?? []) as Team[]; const G = (games ?? []) as Game[]; const R = (players ?? []) as Player[];
  const names = new Map(T.map((t) => [t.id, t.name])); const teamName = (id: number) => names.get(id) ?? "TBA";
  const joined = !!user && (members ?? []).some((m) => m.user_id === user.id);
  const { data: myRequest } = user
    ? await supabase.from("team_requests").select("id, team_id, status").eq("league_id", league.id).eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle()
    : { data: null };
  const staff = { runs: false, keeps: false };
  if (user) {
    const [{ data: runs }, { data: mgr }] = await Promise.all([
      supabase.rpc("can_run_league", { lid: league.id }),
      supabase.from("team_managers").select("team_id").eq("user_id", user.id).in("team_id", T.map((t) => t.id).concat(0)),
    ]);
    staff.runs = !!runs; staff.keeps = !!mgr?.length;
  }
  const color = league.primary_color || "#1636d6"; const accent = league.accent_color || "#ffc22e";
  const path = `/${league.slug ?? league.id}`;
  const parks = (league.fields ?? []) as Park[];
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = G.filter((g) => g.game_date >= today);
  const nextDay = (upcoming[0] ?? G[G.length - 1])?.game_date;
  const active = TABS.some(([k]) => k === tab) ? tab : "home";

  return (
    <div className="bg-chalk text-ink">
      {/* League header in the league's own colors */}
      <header className="text-white pt-[72px]" style={{ background: color }}>
        <div className="h-1.5" style={{ background: accent }} />
        <div className="max-w-6xl mx-auto px-5 py-10 flex flex-col sm:flex-row sm:items-center gap-6">
          {league.logo_url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={league.logo_url} alt={`${league.name} logo`} className="size-28 sm:size-32 rounded-2xl object-cover bg-white ring-4 ring-white/15" />
            : <div className="size-28 rounded-2xl bg-white grid place-items-center font-display font-extrabold text-4xl" style={{ color }}>{league.name.slice(0, 3)}</div>}
          <div className="flex-1 min-w-0">
            <h1 className="font-display font-extrabold text-4xl sm:text-6xl leading-[.95]">{league.name}</h1>
            <p className="mt-2 text-white/75 text-lg">{league.tagline || `${league.city}, ${league.state}`}{league.play_day ? `. ${league.game_nights || league.play_day}.` : ""}</p>
          </div>
          <div className="flex flex-col items-start sm:items-end gap-2">
            {joined ? (
              <form action={leaveLeague} className="flex items-center gap-3">
                <input type="hidden" name="league_id" value={league.id} /><input type="hidden" name="path" value={path} />
                <span className="rounded-full bg-white text-ink font-bold px-5 py-2.5">You&apos;re in this league</span>
                <button className="text-white/70 underline text-sm">Leave</button>
              </form>
            ) : myRequest?.status === "pending" ? (
              <form action={cancelRequest} className="flex flex-col items-start sm:items-end gap-1">
                <input type="hidden" name="request_id" value={myRequest.id} /><input type="hidden" name="path" value={path} />
                <span className="rounded-full bg-white text-ink font-bold px-5 py-2.5">Waiting on the {teamName(myRequest.team_id)} manager</span>
                <button className="text-white/70 underline text-sm">Cancel request</button>
              </form>
            ) : (
              <form action={joinLeague} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input type="hidden" name="league_id" value={league.id} /><input type="hidden" name="path" value={path} />
                {user && T.length > 0 && (
                  <label><span className="sr-only">Which team do you play for?</span>
                    <select name="team_id" required defaultValue="" autoFocus={join === "pick"} className="rounded-full bg-white text-ink font-semibold px-4 py-3">
                      <option value="" disabled>Which team do you play for?</option>
                      {[...T].sort((a, b) => a.name.localeCompare(b.name)).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select></label>
                )}
                <button className="rounded-full font-bold px-6 py-3 text-white hover:brightness-110" style={{ background: accent }}>{!user ? "Create a profile to join" : T.length ? "Ask to join" : "Join this league"}</button>
                {myRequest?.status === "declined" && <span className="text-sm text-white/75">Your last request was declined. You can pick a team and ask again.</span>}
              </form>
            )}
            {(staff.runs || staff.keeps) && (
              <div className="flex flex-wrap gap-2">
                <Link href={`${path}/score`} className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-bold hover:bg-white/25"><span className="size-2 rounded-full bg-cardinal" aria-hidden="true" />Scoreboard and book</Link>
                <Link href={`${path}/manage`} className="rounded-full bg-white/15 px-4 py-2 text-sm font-bold hover:bg-white/25">{staff.runs ? "Managers and passes" : "Day passes"}</Link>
              </div>
            )}
            <Link href="/" className="inline-flex items-center gap-2 text-xs text-white/60 hover:text-white"><Crest height={26} />Part of Diamond HQ</Link>
          </div>
        </div>
        <nav aria-label="League sections" className="bg-black/20">
          <div className="max-w-6xl mx-auto px-5 flex gap-1 overflow-x-auto">
            {TABS.map(([k, label]) => (
              <Link key={k} href={k === "home" ? path : `${path}?tab=${k}`} aria-current={active === k ? "page" : undefined}
                className={`px-4 py-3.5 text-sm font-semibold whitespace-nowrap border-b-[3px] ${active === k ? "text-white" : "text-white/60 border-transparent hover:text-white"}`}
                style={active === k ? { borderColor: accent } : undefined}>{label}</Link>
            ))}
          </div>
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-10 min-h-[50vh]">
        {active === "home" && (
          <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
            <div className="space-y-10">
              {league.news && <section className="rounded-xl border-l-8 bg-white p-5" style={{ borderColor: accent }}><h2 className="font-display font-extrabold text-xl">League news</h2><p className="mt-1 whitespace-pre-line">{league.news}</p></section>}
              <section>
                <div className="flex items-baseline justify-between"><h2 className="font-display font-extrabold text-2xl">{upcoming.length ? "Next up" : "Latest games"}</h2>
                  <Link href={`${path}?tab=schedule`} className="text-sm font-semibold underline">Full schedule</Link></div>
                <div className="mt-4"><ScheduleList games={G.filter((g) => g.game_date === nextDay)} teamName={teamName} path={path} /></div>
              </section>
              <section>
                <div className="flex items-baseline justify-between"><h2 className="font-display font-extrabold text-2xl">Batting leaders</h2>
                  <Link href={`${path}?tab=stats`} className="text-sm font-semibold underline">All stats</Link></div>
                <div className="mt-4"><StatsTable players={R} teamName={teamName} limit={5} /></div>
              </section>
            </div>
            <aside className="space-y-6">
              {byDivision(T).map(([d, list]) => <StandingsTable key={d} name={d === "League" ? "Standings" : `${d} Division`} teams={list} color={accent} compact />)}
              <section className="rounded-xl bg-white border border-ink/10 p-5">
                <h2 className="font-display font-extrabold text-xl">About the league</h2>
                <p className="mt-2 text-ink/75">{league.description}</p>
                {league.facebook_url && <a href={league.facebook_url} target="_blank" rel="noopener" className="mt-4 inline-block rounded-full bg-[#1877f2] text-white font-semibold px-5 py-2.5">Join the Facebook group</a>}
                {league.contact_email && <p className="mt-3 text-sm">Contact: <a className="underline" href={`mailto:${league.contact_email}`}>{league.contact_email}</a></p>}
              </section>
            </aside>
          </div>
        )}

        {active === "standings" && <div className="grid gap-6 lg:grid-cols-2">{byDivision(T).map(([d, list]) => <StandingsTable key={d} name={d === "League" ? "Standings" : `${d} Division`} teams={list} color={accent} />)}</div>}

        {active === "schedule" && <ScheduleList games={G} teamName={teamName} path={path} />}

        {active === "teams" && (() => {
          const selected = T.find((t) => String(t.id) === teamParam);
          if (selected) {
            const roster = R.filter((p) => p.team_id === selected.id);
            return (
              <div>
                <Link href={`${path}?tab=teams`} className="text-sm font-semibold underline">All teams</Link>
                <h2 className="mt-3 font-display font-extrabold text-4xl">{selected.name}</h2>
                <p className="text-ink/60">{selected.division ? `${selected.division} Division. ` : ""}{selected.wins}–{selected.losses}, {selected.runs_for} runs scored, {selected.runs_against} allowed.</p>
                <h3 className="mt-8 font-display font-extrabold text-2xl">Roster</h3>
                <div className="mt-3">{roster.length ? <StatsTable players={roster} teamName={teamName} /> : <p className="text-ink/60">The roster hasn&apos;t been added yet.</p>}</div>
              </div>
            );
          }
          return (
            <div className="space-y-10">
              {byDivision(T).map(([d, list]) => (
                <section key={d}>
                  <h2 className="font-display font-extrabold text-2xl">{d === "League" ? "Teams" : `${d} Division`}</h2>
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {[...list].sort((a, b) => a.name.localeCompare(b.name)).map((t) => (
                      <li key={t.id}><Link href={`${path}?tab=teams&team=${t.id}`} className="flex items-center justify-between rounded-xl bg-white border border-ink/10 px-5 py-4 hover:border-ink/40">
                        <span className="font-display font-extrabold text-lg">{t.name}</span><span className="tabular-nums text-ink/60">{t.wins}–{t.losses}</span></Link></li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          );
        })()}

        {active === "stats" && <div><h2 className="font-display font-extrabold text-3xl mb-4">Batting stats</h2><StatsTable players={R} teamName={teamName} /></div>}

        {active === "rules" && (
          <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
            <section className="rounded-xl bg-white border border-ink/10 p-6">
              <h2 className="font-display font-extrabold text-3xl">League rules</h2>
              {league.rules ? <div className="mt-4 whitespace-pre-line leading-relaxed text-ink/85">{league.rules}</div>
                : <p className="mt-3 text-ink/60">The commissioner hasn&apos;t posted the rules yet.</p>}
            </section>
            {staff.runs && (
              <form action={saveRules} className="rounded-xl bg-white border border-ink/10 p-6 space-y-3 h-fit">
                <input type="hidden" name="league_id" value={league.id} /><input type="hidden" name="path" value={path} />
                <label className="block"><span className="font-display font-extrabold text-xl">Edit the rules</span>
                  <span className="block text-sm text-ink/60">Only you (the commissioner) and Diamond HQ admins see this box. Start each rule on its own line.</span>
                  <textarea name="rules" defaultValue={league.rules ?? ""} rows={14} maxLength={20000} className="mt-2 w-full rounded-lg border border-ink/20 p-3 font-sans" placeholder={"1. Games are 7 innings or 1 hour 15 minutes.\n2. 1-1 count to start each at-bat.\n3. Home run limit: 3 per team per game."} /></label>
                {saved && <p role="status" className={`text-sm font-semibold ${saved === "yes" ? "text-green-700" : "text-cardinal"}`}>{saved === "yes" ? "Rules saved." : "The rules couldn’t be saved."}</p>}
                <button className="rounded-full font-bold px-6 py-3 text-white" style={{ background: color }}>Save rules</button>
              </form>
            )}
          </div>
        )}

        {active === "fields" && (
          <div className="grid gap-4 md:grid-cols-2">
            {parks.length ? parks.map((p) => (
              <section key={p.name} className="rounded-xl bg-white border border-ink/10 p-5">
                <h2 className="font-display font-extrabold text-xl">{p.name}</h2>
                <p className="text-ink/70">{p.address}</p>
                {!!p.fields?.length && <ul className="mt-3 text-sm text-ink/70 list-disc pl-5">{p.fields.map((f) => <li key={f}>{f}</li>)}</ul>}
                <a href={`https://maps.google.com/?q=${encodeURIComponent(p.address)}`} target="_blank" rel="noopener" className="mt-4 inline-block text-sm font-semibold underline">Directions</a>
              </section>
            )) : <p className="text-ink/60">No fields listed yet.</p>}
          </div>
        )}
      </main>
    </div>
  );
}

export default function LeaguePage({ params, searchParams }: { params: P; searchParams: SP }) {
  return <Suspense fallback={<div className="h-96 bg-royal" />}><LeagueSite params={params} searchParams={searchParams} /></Suspense>;
}
