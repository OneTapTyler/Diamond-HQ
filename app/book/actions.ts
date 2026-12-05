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
