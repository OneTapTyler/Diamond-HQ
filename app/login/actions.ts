"use server";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase";

export async function signIn(formData: FormData) {
  const next = String(formData.get("next") || "/");
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email")), password: String(formData.get("password")),
  });
  if (error) redirect(`/login?error=${encodeURIComponent(error.message)}&next=${encodeURIComponent(next)}`);
  redirect(next);
}

export async function signUp(formData: FormData) {
  const next = String(formData.get("next") || "/");
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signUp({
    email: String(formData.get("email")), password: String(formData.get("password")),
    options: { data: { full_name: String(formData.get("name") || "") } },
  });
  if (error) redirect(`/login?error=${encodeURIComponent(error.message)}&next=${encodeURIComponent(next)}`);
  if (!data.session) redirect(`/login?message=${encodeURIComponent("Check your email to confirm your account, then log in.")}&next=${encodeURIComponent(next)}`);
  redirect(next);
}

export async function signOut() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect("/");
}
