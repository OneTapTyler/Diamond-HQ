import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase";
import { saveAtBat, endGameFromBook, undoLastPlay } from "@/app/book/actions";
import BookPad from "@/app/components/BookPad";
import LineupBox from "@/app/components/LineupBox";
import { readBases, EMPTY } from "@/lib/book";

type P = Promise<{ league: string; game: string }>;
type SP = Promise<{ side?: string; inning?: string; half?: string; edit?: string; error?: string; notice?: string }>;
type Entry = { id: number; inning: number; half: "top" | "bottom"; slot: number; player_id: number | null; result: string; rbi: number; scored: boolean; outs_after: number; bases_after: unknown };
type Mismatch = { inning: number; half: "top" | "bottom"; slot: number; reason: string };

export const metadata: Metadata = { title: "The book | Diamond HQ" };

const RESULTS: [string, string][] = [["1B", "Single"], ["2B", "Double"], ["3B", "Triple"], ["HR", "Home run"], ["BB", "Walk"], ["K", "Strikeout"], ["FO", "Pop / fly out"], ["GO", "Groundout"], ["SF", "Sac fly"], ["ROE", "Reached on error"], ["FC", "Fielder's choice"]];
const label = (code: string) => RESULTS.find(([c]) => c === code)?.[1] ?? code;
const ordinal = (n: number) => n + (["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th");
const halfName = (h: string, i: number) => `${h === "top" ? "Top" : "Bottom"} ${ordinal(i)}`;

async function Book({ params, searchParams }: { params: P; searchParams: SP }) {
  const { league: key, game: gameKey } = await params;
  const sp = await searchParams;
  const supabase = await supabaseServer();
  const q = supabase.from("leagues").select("id, name, slug");
  const { data: league } = /^\d+$/.test(key) ? await q.eq("id", key).maybeSingle() : await q.eq("slug", key.toLowerCase()).maybeSingle();
  if (!league) notFound();
  const leaguePath = `/${league.slug ?? league.id}`;
  const base = `${leaguePath}/book/${gameKey}`;
  const { data: { user } } = await supabase.auth.getUser();

  const { data: game } = await supabase.from("league_games").select("*").eq("id", Number(gameKey)).eq("league_id", league.id).maybeSingle();
  if (!game) notFound();
  const [{ data: canHome }, { data: canAway }, { data: teams }, { data: roster }, { data: entries }, { data: mism }, { data: lineups }] = await Promise.all([
    user ? supabase.rpc("can_keep_book", { tid: game.home_team_id }) : Promise.resolve({ data: false }),
    user ? supabase.rpc("can_keep_book", { tid: game.away_team_id }) : Promise.resolve({ data: false }),
    supabase.from("league_teams").select("id, name").in("id", [game.home_team_id, game.away_team_id]),
    supabase.from("roster_players").select("id, team_id, name, number").in("team_id", [game.home_team_id, game.away_team_id]).order("name"),
    supabase.from("book_entries").select("id, book_side, inning, half, slot, player_id, result, rbi, scored, outs_after, bases_after").eq("game_id", game.id).order("inning").order("half", { ascending: false }).order("slot"),
    supabase.rpc("book_mismatches", { gid: game.id }),
    supabase.from("game_lineups").select("team_id, slot, player_id").eq("game_id", Number(gameKey)).order("slot"),
  ]);
  const teamName = (id: number) => (teams ?? []).find((t) => t.id === id)?.name ?? "TBA";
  const home = teamName(game.home_team_id), away = teamName(game.away_team_id);

  // Everyone can read both books; you can only write in the book of a team you keep
  const side: "home" | "away" = sp.side === "away" || sp.side === "home" ? sp.side : canHome ? "home" : canAway ? "away" : "home";
  const canEdit = !!(side === "home" ? canHome : canAway);
  type Pl = { id: number; name: string; number: string | null };
  const asPl = (p: { id: number; name: string; number: string | null }): Pl => ({ id: p.id, name: p.name, number: p.number ?? null });
  const lineupOf = (teamId: number) => {
    const rosterT = (roster ?? []).filter((p) => p.team_id === teamId).map(asPl);
    const set = (lineups ?? []).filter((l) => l.team_id === teamId);
    const order = set.length ? set.map((l) => rosterT.find((p) => p.id === l.player_id)).filter((p): p is Pl => !!p) : rosterT;
    return { order, bench: rosterT.filter((p) => !order.some((o) => o.id === p.id)) };
  };
  const mine = ((entries ?? []) as (Entry & { book_side: string })[]).filter((e) => e.book_side === side);
  const last = mine.at(-1);
  const now = !last ? { inning: 1, half: "top" as const } : last.outs_after >= 3
    ? (last.half === "top" ? { inning: last.inning, half: "bottom" as const } : { inning: last.inning + 1, half: "top" as const })
    : { inning: last.inning, half: last.half };
  const browsing = !!(sp.inning || sp.half);
  const inning = Number(sp.inning) || now.inning;
  const half: "top" | "bottom" = sp.half === "bottom" || sp.half === "top" ? sp.half : now.half;
  const here = `${base}?side=${side}&inning=${inning}&half=${half}`;
  const battingTeam = half === "top" ? game.away_team_id : game.home_team_id;
  const players = (roster ?? []).filter((p) => p.team_id === battingTeam);
  const pname = (id: number | null) => { const p = (roster ?? []).find((r) => r.id === id); return p ? `${p.name}${p.number ? ` #${p.number}` : ""}` : "Unknown batter"; };
  const nowTeam = now.half === "top" ? game.away_team_id : game.home_team_id;
  const nowLineup = lineupOf(nowTeam);
  const padPlayers = [...nowLineup.order, ...nowLineup.bench];
  const names: Record<number, string> = Object.fromEntries((roster ?? []).map((p) => [p.id, p.name]));
  const teamABs = mine.filter((e) => e.half === now.half && e.player_id !== null);
  const lastOfTeam = teamABs.at(-1);
  let at = lastOfTeam ? nowLineup.order.findIndex((p) => p.id === lastOfTeam.player_id) : -1;
  if (lastOfTeam && at < 0) at = (teamABs.length - 1) % Math.max(1, nowLineup.order.length); // last batter was subbed out
  const upNext = nowLineup.order.length ? nowLineup.order[(at + 1) % nowLineup.order.length].id : padPlayers[0]?.id ?? null;
  const otherTeam = nowTeam === game.home_team_id ? game.away_team_id : game.home_team_id;
  const otherLineup = lineupOf(otherTeam);
  const canKeep = (tid: number) => !!(tid === game.home_team_id ? canHome : canAway);
  const inHalf = mine.filter((e) => e.inning === inning && e.half === half).sort((a, b) => a.slot - b.slot);
  const editing = inHalf.find((e) => String(e.slot) === sp.edit);
  const slot = editing?.slot ?? (inHalf.at(-1)?.slot ?? 0) + 1;
  const flags = (mism ?? []) as Mismatch[];
  const flagged = (e: Entry) => flags.find((m) => m.inning === e.inning && m.half === e.half && m.slot === e.slot);
  const final = game.status === "final";
  const prev = half === "bottom" ? `inning=${inning}&half=top` : inning > 1 ? `inning=${inning - 1}&half=bottom` : null;
  const next = half === "top" ? `inning=${inning}&half=bottom` : `inning=${inning + 1}&half=top`;

  return (
    <>
      <p className="mt-2 text-white/60">{away} at {home} · {league.name}{final && " · Final"}</p>
      {(

        <nav aria-label="Which book" className="mt-5 inline-flex rounded-full bg-white/10 p-1">
          {(["home", "away"] as const).map((s) => (
            <Link key={s} href={`${base}?side=${s}&inning=${inning}&half=${half}`} aria-current={side === s ? "page" : undefined}
              className={`rounded-full px-5 py-2 text-sm font-bold ${side === s ? "bg-gold text-night" : "text-white/75 hover:text-white"}`}>{s === "home" ? `${home} book` : `${away} book`}</Link>
          ))}
        </nav>
      )}
      <p className="mt-4 text-sm text-white/55">
        {side === "home" ? `${home}’s book (home). It’s the official one.` : `${away}’s book (away). It only counts if ${home} isn’t keeping one.`}
        {canEdit ? " You can edit this book." : " You can view this book but only edit your own team’s."}
      </p>

      {sp.error && <p role="alert" className="mt-5 rounded-2xl bg-cardinal/20 border border-cardinal px-5 py-3 font-semibold">{sp.error}</p>}
      {sp.notice && <p role="status" className="mt-5 rounded-2xl bg-white/10 border border-white/20 px-5 py-3 font-semibold">{sp.notice}</p>}

      {!final && !editing && canEdit && (
        <div className="mt-6">
          <BookPad key={mine.length} gameId={game.id} side={side} path={base} battingTeamId={nowTeam}
            inning={now.inning} half={now.half}
            outs={last && last.outs_after < 3 ? last.outs_after : 0}
            bases={last && last.outs_after < 3 ? readBases(last.bases_after) : EMPTY}
            battingName={now.half === "top" ? away : home} awayName={away} homeName={home}
            awayRuns={mine.filter((e) => e.half === "top" && e.scored).length}
            homeRuns={mine.filter((e) => e.half === "bottom" && e.scored).length}
            players={padPlayers} names={names} nextBatter={upNext} />
          {last && (
            <form action={undoLastPlay} className="mt-4">
              <input type="hidden" name="game_id" value={game.id} /><input type="hidden" name="side" value={side} /><input type="hidden" name="path" value={here} />
              <button className="rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold hover:bg-white/20">Undo last at-bat ({pname(last.player_id)}, {label(last.result)})</button>
            </form>
          )}
        </div>
      )}

      {!final && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {[[nowTeam, nowLineup], [otherTeam, otherLineup]].map(([tid, lu]) => {
            const t = tid as number; const l = lu as ReturnType<typeof lineupOf>;
            return <LineupBox key={t} gameId={game.id} teamId={t} teamName={teamName(t)} path={base} editable={canKeep(t)} inning={now.inning}
              order={l.order} bench={l.bench} upNext={t === nowTeam ? upNext : null} />;
          })}
        </div>
      )}

      {flags.length > 0 && (
        <section className="mt-6 rounded-2xl border-2 border-cardinal bg-cardinal/10 p-5" aria-labelledby="flags">
          <h2 id="flags" className="font-display font-extrabold text-2xl">The books don’t match</h2>
          <p className="mt-1 text-white/70">Fix these before the game ends, or those at-bats are washed from the stat sheet.</p>
          <ul className="mt-3 space-y-1.5">
            {flags.map((m) => (
              <li key={`${m.inning}${m.half}${m.slot}`}>
                <Link href={`${base}?side=${side}&inning=${m.inning}&half=${m.half}&edit=${m.slot}`} className="underline underline-offset-4 hover:text-gold">
                  {halfName(m.half, m.inning)}, batter {m.slot}: {m.reason}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <h2 className="mt-10 font-display font-extrabold text-2xl">{browsing ? "Play by play" : "This half-inning"}</h2>
      <div className="mt-3 flex items-center justify-between gap-3">
        {prev ? <Link href={`${base}?side=${side}&${prev}`} className="rounded-full bg-white/10 px-4 py-2 font-bold hover:bg-white/20">← Back</Link> : <span />}
        <h3 className="font-display font-black italic text-3xl text-center">{halfName(half, inning)}<span className="block text-base not-italic font-semibold text-white/55">{half === "top" ? away : home} batting</span></h3>
        <Link href={`${base}?side=${side}&${next}`} className="rounded-full bg-white/10 px-4 py-2 font-bold hover:bg-white/20">Next →</Link>
      </div>

      <ol className="mt-6 divide-y divide-white/10 rounded-2xl border border-white/10">
        {inHalf.length ? inHalf.map((e) => {
          const f = flagged(e);
          return (
            <li key={e.id} className={`grid grid-cols-[auto_1fr_auto] items-center gap-4 px-5 py-3 ${f ? "bg-cardinal/15" : ""}`}>
              <span className="font-display font-black text-2xl text-white/40 w-7">{e.slot}</span>
              <div>
                <p className="font-semibold">{pname(e.player_id)}</p>
                <p className="text-sm text-white/60">{label(e.result)}{e.rbi ? `, ${e.rbi} RBI` : ""}{e.scored ? ", scored" : ""}</p>
                {f && <p className="text-sm font-semibold text-cardinal">Doesn’t match: {f.reason.toLowerCase()}</p>}
              </div>
              {!final && (
                <div className="flex gap-2 text-sm">
                  {canEdit && <Link href={`${here}&edit=${e.slot}`} className="rounded-lg bg-white/10 px-3 py-2 font-bold hover:bg-white/20">Fix</Link>}
                </div>
              )}
            </li>
          );
        }) : <li className="px-5 py-4 text-white/55">No at-bats in this half-inning yet.</li>}
      </ol>

      {!final && editing && canEdit && (
        <form action={saveAtBat} className="mt-6 rounded-3xl glass border border-white/15 p-5 sm:p-6 space-y-5">
          <h3 className="font-display font-extrabold text-2xl">{editing ? `Fix batter ${slot}` : `Batter ${slot}`}</h3>
          {[["game_id", game.id], ["side", side], ["inning", inning], ["half", half], ["slot", slot], ["path", here]].map(([n, v]) => <input key={n} type="hidden" name={String(n)} value={String(v)} />)}
          <label className="block">
            <span className="text-sm font-semibold text-white/70">Batter</span>
            <select name="player_id" required defaultValue={editing?.player_id ?? ""} className="mt-1 w-full rounded-xl bg-night border border-white/20 px-4 py-3 text-lg">
              <option value="" disabled>Choose the batter</option>
              {players.map((p) => <option key={p.id} value={p.id}>{p.name}{p.number ? ` #${p.number}` : ""}</option>)}
            </select>
            {!players.length && <span className="mt-1 block text-sm text-cardinal">This team has no roster yet.</span>}
          </label>
          <fieldset>
            <legend className="text-sm font-semibold text-white/70">How it ended</legend>
            <div className="mt-2 grid grid-cols-3 sm:grid-cols-4 gap-2">
              {RESULTS.map(([code, name]) => (
                <label key={code} className="relative">
                  <input type="radio" name="result" value={code} required defaultChecked={editing?.result === code} className="peer sr-only" />
                  <span className="block rounded-xl bg-white/10 px-2 py-3 text-center font-bold cursor-pointer peer-checked:bg-gold peer-checked:text-night peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-gold">{name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-wrap items-end gap-6">
            <label><span className="text-sm font-semibold text-white/70">RBI</span>
              <select name="rbi" defaultValue={editing?.rbi ?? 0} className="mt-1 block rounded-xl bg-night border border-white/20 px-4 py-3 text-lg">{[0, 1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}</select></label>
            <label className="flex items-center gap-3 py-3"><input type="checkbox" name="scored" defaultChecked={editing?.scored} className="size-6 accent-[var(--color-gold)]" /><span className="font-semibold">This batter scored</span></label>
          </div>
          <p className="text-sm text-white/50">If a runner scores later, come back and tap Fix on their at-bat to check “scored”.</p>
          <div className="flex gap-3">
            <button className="flex-1 rounded-xl bg-gold text-night font-bold text-lg px-6 py-4 hover:bg-white">{editing ? "Save fix" : "Save at-bat"}</button>
            {editing && <Link href={here} className="rounded-xl bg-white/10 px-6 py-4 font-bold">Cancel</Link>}
          </div>
        </form>
      )}

      <div className="mt-10 flex flex-wrap gap-3 border-t border-white/10 pt-6">
        {(canHome || canAway) && <Link href={`${leaguePath}/score`} className="rounded-xl bg-white/10 px-5 py-3 font-bold hover:bg-white/20">Live scoreboard</Link>}
        {!final && (canHome || canAway) && (
          <form action={endGameFromBook}>
            <input type="hidden" name="game_id" value={game.id} /><input type="hidden" name="path" value={here} />
            <button className="rounded-xl bg-cardinal px-5 py-3 font-bold hover:brightness-110">End game and apply stats</button>
          </form>
        )}
      </div>
    </>
  );
}

export default function BookPage({ params, searchParams }: { params: P; searchParams: SP }) {
  return (
    <div className="bg-night text-white min-h-screen">
      <div className="max-w-3xl mx-auto px-5 pt-32 pb-24">
        <h1 className="font-display font-black italic text-5xl sm:text-6xl leading-none">The book</h1>
        <Suspense fallback={<div className="mt-8 h-64 rounded-3xl bg-white/5" />}><Book params={params} searchParams={searchParams} /></Suspense>
      </div>
    </div>
  );
}
