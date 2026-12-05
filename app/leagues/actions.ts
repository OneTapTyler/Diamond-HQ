"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase";
import { lookupZip } from "@/lib/geo";

const RESERVED = new Set(["login", "leagues", "api", "admin", "about", "new", "live", "requests", "profile", "players", "schedule"]);

export async function createLeague(formData: FormData) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?mode=signup&next=/leagues/new");

  const place = lookupZip(String(formData.get("zip") || ""));
  if (!place) redirect(`/leagues/new?error=${encodeURIComponent("That zip code wasn't found.")}`);

  const slug = String(formData.get("slug") || "").toLowerCase().trim().replace(/[^a-z0-9-]/g, "") || null;
  if (slug && (RESERVED.has(slug) || slug.length < 3)) redirect(`/leagues/new?error=${encodeURIComponent("That web address is taken. Try another.")}`);

  const { data, error } = await supabase.from("leagues").insert({
    name: String(formData.get("name")),
    slug,
    primary_color: /^#[0-9a-f]{6}$/i.test(String(formData.get("primary_color"))) ? String(formData.get("primary_color")) : "#d9622b",
    city: place.city, state: place.state, zip: place.zip,
    latitude: place.latitude, longitude: place.longitude,
    game_nights: String(formData.get("game_nights") || "") || null,
    division: String(formData.get("division") || "Men's Slowpitch"),
    kind: ["league", "tournament", "pickup"].includes(String(formData.get("kind"))) ? String(formData.get("kind")) : "league",
    starts_on: String(formData.get("starts_on") || "") || null,
    description: String(formData.get("description") || "") || null,
    contact_email: String(formData.get("contact_email") || user.email || ""),
    created_by: user.id,
  }).select("id").single();
  if (error) {
    const msg = error.code === "23505" ? "That web address is taken. Try another." : error.message;
    redirect(`/leagues/new?error=${encodeURIComponent(msg)}`);
  }

  // The commissioner joins automatically once they have a profile
  const { data: profile } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (profile) await supabase.from("league_members").insert({ league_id: data.id, user_id: user.id, role: "commissioner" });
  redirect(`/${slug ?? data.id}`);
}

export async function joinLeague(formData: FormData) {
  const id = Number(formData.get("league_id"));
  const path = String(formData.get("path") || "/");
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?mode=signup&next=${encodeURIComponent(path)}`);
  const { data: profile } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (!profile) redirect(`/profile?next=${encodeURIComponent(path)}`);
  const teamId = Number(formData.get("team_id")) || null;
  if (teamId) {
    // Ask the team's manager to approve; they see it next time they sign in
    await supabase.from("team_requests").insert({ league_id: id, team_id: teamId, user_id: user.id });
  } else {
    const { count } = await supabase.from("league_teams").select("id", { count: "exact", head: true }).eq("league_id", id);
    if (count) redirect(`${path}?join=pick`);
    await supabase.from("league_members").insert({ league_id: id, user_id: user.id });
  }
  revalidatePath(path);
  redirect(path);
}

export async function cancelRequest(formData: FormData) {
  const supabase = await supabaseServer();
  await supabase.from("team_requests").delete().eq("id", Number(formData.get("request_id")));
  const path = String(formData.get("path") || "/");
  revalidatePath(path);
  redirect(path);
}

export async function decideRequest(formData: FormData) {
  const supabase = await supabaseServer();
  await supabase.rpc("decide_team_request", { rid: Number(formData.get("request_id")), approve: formData.get("approve") === "yes" });
  const path = String(formData.get("path") || "/requests");
  revalidatePath(path, "layout");
  redirect(path);
}

export async function leaveLeague(formData: FormData) {
  const id = Number(formData.get("league_id"));
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  await supabase.from("league_members").delete().eq("league_id", id).eq("user_id", user.id);
  revalidatePath(String(formData.get("path") || "/"));
}

/** The commissioner (or an admin) writes the league's rules. */
export async function saveRules(formData: FormData) {
  const supabase = await supabaseServer();
  const id = Number(formData.get("league_id"));
  const path = String(formData.get("path") || "/");
  const rules = String(formData.get("rules") || "").slice(0, 20000).trim() || null;
  const { error } = await supabase.from("leagues").update({ rules }).eq("id", id);
  revalidatePath(path);
  redirect(`${path}?tab=rules${error ? "&saved=no" : "&saved=yes"}`);
}
