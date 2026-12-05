"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase";

type Row = {
  id: number; status: string; home_score: number | null; away_score: number | null;
  inning: number; inning_half: "top" | "bottom"; outs: number;
  on_first: boolean; on_second: boolean; on_third: boolean;
};

const clearBases = { on_first: false, on_second: false, on_third: false };

/** Moves to the next half-inning: outs and bases reset. */
function nextHalf(g: Row) {
  return g.inning_half === "top"
    ? { inning_half: "bottom" as const, outs: 0, ...clearBases }
    : { inning_half: "top" as const, inning: Math.min(30, g.inning + 1), outs: 0, ...clearBases };
}

/**
 * Scorekeeping for a commissioner. Database rules only let the league's
 * commissioner change its games, so anyone else's request changes nothing.
 */
export async function scoreGame(formData: FormData) {
  const id = Number(formData.get("game_id"));
  const op = String(formData.get("op"));
  const back = String(formData.get("path") || "/");
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(back)}`);

  const { data: g } = await supabase.from("league_games")
    .select("id, status, home_score, away_score, inning, inning_half, outs, on_first, on_second, on_third")
    .eq("id", id).maybeSingle<Row>();
  if (!g) return;

  const home = g.home_score ?? 0, away = g.away_score ?? 0;
  const batting = g.inning_half === "top" ? "away_score" : "home_score";
  let patch: Record<string, unknown> = {};
  switch (op) {
    case "start": patch = { status: "live", home_score: home, away_score: away, inning: 1, inning_half: "top", outs: 0, ...clearBases }; break;
    case "resume": patch = { status: "live" }; break;
    case "run": patch = { [batting]: (batting === "home_score" ? home : away) + 1 }; break;
    case "home+": patch = { home_score: home + 1 }; break;
    case "home-": patch = { home_score: Math.max(0, home - 1) }; break;
    case "away+": patch = { away_score: away + 1 }; break;
    case "away-": patch = { away_score: Math.max(0, away - 1) }; break;
    case "out": patch = g.outs >= 2 ? nextHalf(g) : { outs: g.outs + 1 }; break;
    case "unout": patch = { outs: Math.max(0, g.outs - 1) }; break;
    case "first": patch = { on_first: !g.on_first }; break;
    case "second": patch = { on_second: !g.on_second }; break;
    case "third": patch = { on_third: !g.on_third }; break;
    case "clear": patch = clearBases; break;
    case "next": patch = nextHalf(g); break;
    case "final": {
      await supabase.rpc("end_game", { gid: id });
      for (const p of [back, "/", "/live"]) revalidatePath(p);
      return;
    }
    default: return;
  }
  await supabase.from("league_games").update({ ...patch, live_updated_at: new Date().toISOString() }).eq("id", id);
  revalidatePath(back);
  revalidatePath("/");
  revalidatePath("/live");
}
