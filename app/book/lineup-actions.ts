"use server";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase";

type Supa = Awaited<ReturnType<typeof supabaseServer>>;

/** First edit of a game's lineup starts from the order on screen. */
async function ensureLineup(supabase: Supa, gameId: number, teamId: number, order: number[]) {
  const { count } = await supabase.from("game_lineups").select("slot", { count: "exact", head: true }).eq("game_id", gameId).eq("team_id", teamId);
  if (count) return null;
  const { error } = await supabase.from("game_lineups").insert(order.map((player_id, i) => ({ game_id: gameId, team_id: teamId, slot: i + 1, player_id })));
  return error;
}

const fail = { error: "Only this team’s managers, day-pass holders and the commissioner can change its lineup." };

export async function swapSpots(gameId: number, teamId: number, order: number[], a: number, b: number, path: string) {
  const supabase = await supabaseServer();
  if (await ensureLineup(supabase, gameId, teamId, order)) return fail;
  const { error } = await supabase.rpc("swap_lineup", { gid: gameId, tid: teamId, a, b });
  if (error) return fail;
  revalidatePath(path);
  return { ok: true };
}

/** Puts a bench player into a batting spot and logs the substitution. */
export async function substitute(gameId: number, teamId: number, order: number[], slot: number, inPlayer: number, inning: number, path: string) {
  const supabase = await supabaseServer();
  if (await ensureLineup(supabase, gameId, teamId, order)) return fail;
  const { data: cur } = await supabase.from("game_lineups").select("player_id").eq("game_id", gameId).eq("team_id", teamId).eq("slot", slot).maybeSingle();
  const { error } = await supabase.from("game_lineups").update({ player_id: inPlayer }).eq("game_id", gameId).eq("team_id", teamId).eq("slot", slot);
  if (error) return fail;
  await supabase.from("game_subs").insert({ game_id: gameId, team_id: teamId, slot, out_player: cur?.player_id ?? null, in_player: inPlayer, inning });
  revalidatePath(path);
  return { ok: true };
}

/** Adds a late arrival to the end of the order. */
export async function addToLineup(gameId: number, teamId: number, order: number[], player: number, path: string) {
  const supabase = await supabaseServer();
  if (await ensureLineup(supabase, gameId, teamId, order)) return fail;
  const { data: rows } = await supabase.from("game_lineups").select("slot").eq("game_id", gameId).eq("team_id", teamId).order("slot", { ascending: false }).limit(1);
  const { error } = await supabase.from("game_lineups").insert({ game_id: gameId, team_id: teamId, slot: (rows?.[0]?.slot ?? 0) + 1, player_id: player });
  if (error) return fail;
  revalidatePath(path);
  return { ok: true };
}

/** Takes a player out of the order (left the game, no sub). Later spots move up one. */
export async function removeFromLineup(gameId: number, teamId: number, order: number[], slot: number, inning: number, path: string) {
  const supabase = await supabaseServer();
  if (await ensureLineup(supabase, gameId, teamId, order)) return fail;
  const { data: rows } = await supabase.from("game_lineups").select("slot, player_id").eq("game_id", gameId).eq("team_id", teamId).order("slot");
  const all = rows ?? [];
  const gone = all.find((r) => r.slot === slot);
  if (!gone) return { ok: true };
  const rest = all.filter((r) => r.slot !== slot);
  const { error } = await supabase.from("game_lineups").delete().eq("game_id", gameId).eq("team_id", teamId);
  if (error) return fail;
  if (rest.length) await supabase.from("game_lineups").insert(rest.map((r, i) => ({ game_id: gameId, team_id: teamId, slot: i + 1, player_id: r.player_id })));
  await supabase.from("game_subs").insert({ game_id: gameId, team_id: teamId, slot, out_player: gone.player_id, in_player: null, inning });
  revalidatePath(path);
  return { ok: true };
}
