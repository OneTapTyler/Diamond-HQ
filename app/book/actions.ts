"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase";

const RESULTS = ["1B", "2B", "3B", "HR", "BB", "K", "GO", "FO", "SF", "ROE", "FC"];

/** Adds an at-bat to a team's book, or fixes the one at that slot. Database rules decide who may write. */
export async function saveAtBat(formData: FormData) {
  const supabase = await supabaseServer();
  const back = String(formData.get("path") || "/");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(back)}`);

  const result = String(formData.get("result"));
  const playerId = Number(formData.get("player_id")) || null;
  if (!RESULTS.includes(result) || !playerId) redirect(`${back}&error=${encodeURIComponent("Pick the batter and how the at-bat ended.")}`);

  const row = {
    game_id: Number(formData.get("game_id")),
    book_side: String(formData.get("side")) === "away" ? "away" : "home",
    inning: Math.max(1, Math.min(30, Number(formData.get("inning")) || 1)),
    half: String(formData.get("half")) === "bottom" ? "bottom" : "top",
    slot: Math.max(1, Math.min(40, Number(formData.get("slot")) || 1)),
    player_id: playerId,
    result,
    rbi: Math.max(0, Math.min(4, Number(formData.get("rbi")) || 0)),
    scored: formData.get("scored") === "on",
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.from("book_entries").upsert(row, { onConflict: "game_id,book_side,inning,half,slot" });
  if (error) redirect(`${back}&error=${encodeURIComponent("That couldn't be saved. You may not have access to this book, or the game is over.")}`);
  revalidatePath(back.split("?")[0]);
  redirect(back);
}

export async function deleteAtBat(formData: FormData) {
  const supabase = await supabaseServer();
  const back = String(formData.get("path") || "/");
  await supabase.from("book_entries").delete().eq("id", Number(formData.get("entry_id")));
  revalidatePath(back.split("?")[0]);
  redirect(back);
}

export async function endGameFromBook(formData: FormData) {
  const supabase = await supabaseServer();
  const back = String(formData.get("path") || "/");
  const { data, error } = await supabase.rpc("end_game", { gid: Number(formData.get("game_id")) });
  const r = (data ?? [])[0] as { official: string | null; applied: number; washed: number } | undefined;
  const msg = error ? "The game couldn't be ended." : r?.official ? `Final. ${r.applied} at-bats from the ${r.official} book went on the stat sheet${r.washed ? `, ${r.washed} washed because the books didn't match` : ""}.` : "Final. No book was kept, so no stats were added.";
  for (const p of [back.split("?")[0], "/", "/live"]) revalidatePath(p);
  redirect(`${back}&notice=${encodeURIComponent(msg)}`);
}

type Supa = Awaited<ReturnType<typeof supabaseServer>>;
type Row = { id: number; book_side: string; inning: number; half: "top" | "bottom"; slot: number; player_id: number | null; scored: boolean; outs_after: number; bases_after: unknown; scorers: number[] };

/** Where the next at-bat goes in a team's book: same half-inning, or the next one after 3 outs. */
function nextSpot(rows: Row[]) {
  const last = rows.at(-1);
  if (!last) return { inning: 1, half: "top" as const, slot: 1 };
  if (last.outs_after >= 3) return last.half === "top" ? { inning: last.inning, half: "bottom" as const, slot: 1 } : { inning: last.inning + 1, half: "top" as const, slot: 1 };
  return { inning: last.inning, half: last.half, slot: rows.filter((r) => r.inning === last.inning && r.half === last.half).length + 1 };
}

async function bookRows(supabase: Supa, gameId: number, side: string) {
  const { data } = await supabase.from("book_entries").select("id, book_side, inning, half, slot, player_id, scored, outs_after, bases_after, scorers")
    .eq("game_id", gameId).eq("book_side", side).order("inning").order("half", { ascending: false }).order("slot");
  return (data ?? []) as Row[];
}

/** The official book (home, or away when home keeps none) runs the live scoreboard. */
async function syncScoreboard(supabase: Supa, gameId: number) {
  const { data } = await supabase.from("book_entries").select("book_side, inning, half, slot, scored, outs_after, bases_after")
    .eq("game_id", gameId).order("inning").order("half", { ascending: false }).order("slot");
  const all = (data ?? []) as Row[];
  const side = all.some((r) => r.book_side === "home") ? "home" : "away";
  const rows = all.filter((r) => r.book_side === side);
  const last = rows.at(-1);
  const b = last && last.outs_after < 3 ? (last.bases_after as Record<string, number | null>) : {};
  const spot = nextSpot(rows);
  await supabase.from("league_games").update({
    status: "live",
    away_score: rows.filter((r) => r.half === "top" && r.scored).length,
    home_score: rows.filter((r) => r.half === "bottom" && r.scored).length,
    inning: spot.inning, inning_half: spot.half,
    outs: last && last.outs_after < 3 ? last.outs_after : 0,
    on_first: !!b.first, on_second: !!b.second, on_third: !!b.third,
    live_updated_at: new Date().toISOString(),
  }).eq("id", gameId).neq("status", "final");
}

/** Saves one tap from the book pad: the batter's result, who scored, and where runners ended up. */
export async function recordPlay(input: { gameId: number; side: "home" | "away"; batterId: number; result: string; scorers: number[]; bases: { first: number | null; second: number | null; third: number | null }; outs: number; path: string }) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to keep the book." };
  const rows = await bookRows(supabase, input.gameId, input.side);
  const spot = nextSpot(rows);
  const scorers = [...new Set(input.scorers.map(Number))];
  const { error } = await supabase.from("book_entries").insert({
    game_id: input.gameId, book_side: input.side, inning: spot.inning, half: spot.half, slot: Math.min(40, spot.slot),
    player_id: input.batterId, result: input.result,
    rbi: Math.min(4, ["GO", "K", "FO", "ROE"].includes(input.result) ? 0 : scorers.length),
    scored: scorers.includes(input.batterId), scorers,
    bases_after: input.outs >= 3 ? {} : input.bases, outs_after: Math.max(0, Math.min(3, input.outs)),
  });
  if (error) return { error: "That couldn’t be saved. You may not have access to this book, or the game is over." };
  // Runners who scored get the run on their own at-bat
  const half = rows.filter((r) => r.inning === spot.inning && r.half === spot.half);
  for (const id of scorers.filter((s) => s !== input.batterId)) {
    const theirs = half.filter((r) => r.player_id === id).at(-1);
    if (theirs) await supabase.from("book_entries").update({ scored: true }).eq("id", theirs.id);
  }
  await syncScoreboard(supabase, input.gameId);
  for (const p of [input.path, "/", "/live"]) revalidatePath(p);
  return { ok: true };
}

export async function undoLastPlay(formData: FormData) {
  const supabase = await supabaseServer();
  const gameId = Number(formData.get("game_id"));
  const side = String(formData.get("side"));
  const back = String(formData.get("path") || "/");
  const rows = await bookRows(supabase, gameId, side);
  const last = rows.at(-1);
  if (last) {
    const half = rows.filter((r) => r.inning === last.inning && r.half === last.half && r.id !== last.id);
    for (const id of (last.scorers ?? []).filter((s) => s !== last.player_id)) {
      const theirs = half.filter((r) => r.player_id === id).at(-1);
      if (theirs) await supabase.from("book_entries").update({ scored: false }).eq("id", theirs.id);
    }
    await supabase.from("book_entries").delete().eq("id", last.id);
    await syncScoreboard(supabase, gameId);
  }
  for (const p of [back.split("?")[0], "/", "/live"]) revalidatePath(p);
  redirect(back);
}

/** Adds a throwaway "Test Player N" to a team. It is deleted automatically one day later. */
export async function addTestPlayer(teamId: number, path: string) {
  const supabase = await supabaseServer();
  const { data, error } = await supabase.rpc("add_test_player", { tid: teamId });
  if (error) return { error: "Only people keeping this team’s book can add test players." };
  revalidatePath(path);
  return { id: data as number };
}
