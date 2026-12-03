"use server";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase";

const back = (mode: string, next: string, key: "error" | "message", text: string) =>
  `/login?mode=${mode}&${key}=${encodeURIComponent(text)}&next=${encodeURIComponent(next)}`;

export async function signIn(formData: FormData) {
  const next = String(formData.get("next") || "/");
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email: String(formData.get("email")), password: String(formData.get("password")) });
  if (error) redirect(back("signin", next, "error", error.message));
  redirect(next);
}

export async function signUp(formData: FormData) {
  const next = String(formData.get("next") || "/");
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signUp({ email: String(formData.get("email")), password: String(formData.get("password")) });
  if (error) redirect(back("signup", next, "error", error.message));
  if (!data.session) redirect(back("signin", next, "message", "Check your email to confirm your account, then sign in to finish your profile."));
  redirect(`/profile?next=${encodeURIComponent(next)}`);
}

export async function signOut() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect("/");
}
