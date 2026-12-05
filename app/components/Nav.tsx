import Link from "next/link";
import { supabaseServer } from "@/lib/supabase";
import { signOut } from "@/app/login/actions";
import Logo from "./Logo";

export default async function Nav() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  let name: string | null = null;
  let admin = false;
  let pending = 0;
  if (user) {
    const [{ data }, { data: isAdmin }, { count }] = await Promise.all([
      supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
      supabase.rpc("is_site_admin"),
      supabase.from("team_requests").select("id", { count: "exact", head: true }).eq("status", "pending").neq("user_id", user.id),
    ]);
    name = data?.display_name ?? null; admin = !!isAdmin; pending = count ?? 0;
  }
  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-night/70 backdrop-blur-md border-b border-white/10">
      <div className="max-w-6xl mx-auto px-5 h-[72px] flex items-center justify-between">
        <Link href="/" aria-label="Diamond HQ home"><Logo /></Link>
        <nav className="flex items-center gap-1 sm:gap-6 text-sm font-semibold text-white/85">
          <Link href="/#find" className="hidden md:inline hover:text-white">Find a league</Link>
          <Link href="/?kind=tournament#find" className="hidden md:inline hover:text-white">Tournaments</Link>
          <Link href={user ? "/live" : "/live?view=all"} className="hidden md:inline-flex items-center gap-2 hover:text-white"><span className="size-2 rounded-full bg-cardinal animate-pulse" aria-hidden="true" />Live</Link>
          {user ? (
            <details className="relative group">
              <summary className="list-none cursor-pointer rounded-full bg-white/10 px-4 py-2 hover:bg-white/20 [&::-webkit-details-marker]:hidden">{name ?? "Finish your profile"}{pending > 0 && <span className="ml-2 inline-grid place-items-center min-w-6 h-6 rounded-full bg-cardinal px-1.5 text-xs font-black text-white" aria-label={`${pending} player ${pending === 1 ? "request" : "requests"} waiting`}>{pending}</span>} <span aria-hidden="true">▾</span></summary>
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-ink border border-white/15 shadow-2xl p-2 flex flex-col text-left">
                <Link href={name ? `/players/${user.id}` : "/profile"} className="rounded-xl px-4 py-2.5 hover:bg-white/10">{name ? "My profile" : "Finish your profile"}</Link>
                <Link href="/requests" className="rounded-xl px-4 py-2.5 hover:bg-white/10 flex items-center justify-between">Player requests{pending > 0 && <span className="rounded-full bg-cardinal px-2 text-xs font-black text-white">{pending}</span>}</Link>
                <Link href="/live" className="rounded-xl px-4 py-2.5 hover:bg-white/10 inline-flex items-center gap-2"><span className="size-2 rounded-full bg-cardinal" aria-hidden="true" />My live games</Link>
                <Link href="/live?view=all" className="rounded-xl px-4 py-2.5 hover:bg-white/10">All live games</Link>
                {admin && <Link href="/admin" className="rounded-xl px-4 py-2.5 hover:bg-white/10">Diamond HQ admin</Link>}
                <form action={signOut} className="border-t border-white/10 mt-1 pt-1"><button className="w-full text-left rounded-xl px-4 py-2.5 hover:bg-white/10">Sign out</button></form>
              </div>
            </details>
          ) : (
            <>
              <Link href="/login" className="px-3 py-2 hover:text-white">Sign in</Link>
              <Link href="/login?mode=signup" className="rounded-full bg-gold text-ink px-4 py-2 font-bold hover:bg-white">Create profile</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
