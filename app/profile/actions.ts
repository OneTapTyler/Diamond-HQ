"use server";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase";

export async function saveProfile(formData: FormData) {
  const next = String(formData.get("next") || "");
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const val = (k: string) => String(formData.get(k) || "").trim() || null;
  const { error } = await supabase.from("profiles").upsert({
    id: user.id, display_name: val("display_name") ?? "Player", position: val("position"), bats: val("bats"),
    throws: val("throws"), hometown: val("hometown"), jersey_number: val("jersey_number"),
  });
  if (error) redirect(`/profile?error=${encodeURIComponent(error.message)}&next=${encodeURIComponent(next)}`);
  redirect(next || `/players/${user.id}`);
}
