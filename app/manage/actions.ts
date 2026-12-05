"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase";

const back = (fd: FormData) => String(fd.get("path") || "/");
const go = (path: string, key: "error" | "notice", msg: string) => redirect(`${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(msg)}`);

async function findUser(email: string) {
  const supabase = await supabaseServer();
  const { data } = await supabase.rpc("find_user_by_email", { e: email });
  return (data ?? [])[0] as { id: string; display_name: string | null } | undefined;
}

/** Commissioner or site admin names a team manager (up to 3 per team, enforced by the database). */
export async function addManager(fd: FormData) {
  const path = back(fd);
  const email = String(fd.get("email") || "").trim();
  const u = await findUser(email);
  if (!u) go(path, "error", `No Diamond HQ account uses ${email}. They need to create a profile first.`);
  const supabase = await supabaseServer();
  const { error } = await supabase.from("team_managers").insert({ team_id: Number(fd.get("team_id")), user_id: u!.id });
  if (error) go(path, "error", error.message.includes("at most 3") ? "That team already has 3 managers." : error.code === "23505" ? "They’re already a manager of that team." : "Only the commissioner can add managers.");
  revalidatePath(path.split("?")[0]);
  go(path, "notice", `${u!.display_name ?? email} is now a manager.`);
}

export async function removeManager(fd: FormData) {
  const path = back(fd);
  const supabase = await supabaseServer();
  await supabase.from("team_managers").delete().eq("team_id", Number(fd.get("team_id"))).eq("user_id", String(fd.get("user_id")));
  revalidatePath(path.split("?")[0]);
  redirect(path);
}

/** A manager lets someone keep their team’s book for today only. */
export async function grantPass(fd: FormData) {
  const path = back(fd);
  const email = String(fd.get("email") || "").trim();
  const u = await findUser(email);
  if (!u) go(path, "error", `No Diamond HQ account uses ${email}. They need to create a profile first.`);
  const supabase = await supabaseServer();
  const { error } = await supabase.from("book_passes").insert({ team_id: Number(fd.get("team_id")), user_id: u!.id });
  if (error) go(path, "error", error.code === "23505" ? "They already have a pass for today." : "Only that team’s managers can give a day pass.");
  revalidatePath(path.split("?")[0]);
  go(path, "notice", `${u!.display_name ?? email} can keep the book until midnight tonight.`);
}

export async function revokePass(fd: FormData) {
  const path = back(fd);
  const supabase = await supabaseServer();
  await supabase.from("book_passes").delete().eq("id", Number(fd.get("pass_id")));
  revalidatePath(path.split("?")[0]);
  redirect(path);
}

/** Site admins pick each league’s commissioner. */
export async function setCommissioner(fd: FormData) {
  const path = back(fd);
  const email = String(fd.get("email") || "").trim();
  const u = await findUser(email);
  if (!u) go(path, "error", `No Diamond HQ account uses ${email}. They need to create a profile first.`);
  const supabase = await supabaseServer();
  const { error } = await supabase.from("leagues").update({ commissioner_id: u!.id }).eq("id", Number(fd.get("league_id")));
  if (error) go(path, "error", "Only a Diamond HQ admin can choose the commissioner.");
  revalidatePath(path.split("?")[0]);
  go(path, "notice", `${u!.display_name ?? email} is now the commissioner.`);
}
