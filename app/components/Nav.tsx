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
  let staff = false;
  if (user) {
    const [{ data }, { data: isAdmin }, { count }, { count: mgr }, { count: comm }] = await Promise.all([
      supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
      supabase.rpc("is_site_admin"),
      supabase.from("team_requests").select("id", { count: "exact", head: true }).eq("status", "pending").neq("user_id", user.id),
      supabase.from("team_managers").select("team_id", { count: "exact", head: true }).eq("user_id", user.id),
      supabase.from("leagues").select("id", { count: "exact", head: true }).eq("commissioner_id", user.id),
    ]);
    name = data?.display_name ?? null; admin = !!isAdmin; pending = count ?? 0;
    staff = admin || !!mgr || !!comm;
  }
  const initials = (name ?? "?").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const item = "flex items-center justify-between rounded-lg px-3 py-2 text-white/85 hover:bg-white/10 hover:text-white";
  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-night/70 backdrop-blur-md border-b border-white/10">
      <div className="max-w-6xl mx-auto px-5 h-[72px] flex items-center justify-between">
        <Link href="/" aria-label="Diamond HQ home"><Logo /></Link>
        <nav className="flex items-center gap-1 sm:gap-6 text-sm font-semibold text-white/85">
          <Link href="/#find" className="hidden md:inline hover:text-white">Find a league</Link>
          <Link href="/?kind=tournament#find" className="hidden md:inline hover:text-white">Tournaments</Link>
          <Link href={user ? "/live" : "/live?view=all"} className="hidden md:inline-flex items-center gap-2 hover:text-white"><span className="size-2 rounded-full bg-cardinal animate-pulse" aria-hidden="true" />Live</Link>
          {user ? (
            <details className="relative">
              <summary aria-label={`Account menu${pending ? `, ${pending} player ${pending === 1 ? "request" : "requests"} waiting` : ""}`}
                className="list-none cursor-pointer flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 hover:bg-white/20 [&::-webkit-details-marker]:hidden">
                <span className="relative grid place-items-center size-8 rounded-full bg-gold text-night text-xs font-black">{initials}
                  {pending > 0 && <span className="absolute -top-1 -right-1 grid place-items-center min-w-5 h-5 rounded-full bg-cardinal px-1 text-[11px] font-black text-white ring-2 ring-night">{pending}</span>}
                </span>
                <span className="hidden sm:inline max-w-32 truncate">{name ?? "Your account"}</span>
                <span aria-hidden="true" className="text-white/50">▾</span>
              </summary>
              <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-ink/95 backdrop-blur border border-white/10 shadow-2xl p-1.5 text-left text-sm">
                <Link href={name ? `/players/${user.id}` : "/profile"} className="block rounded-lg px-3 py-2.5 hover:bg-white/10">
                  <span className="block font-bold text-white">{name ?? "Finish your profile"}</span>
                  <span className="block text-xs font-normal text-white/50">{name ? "View profile and stats" : "Needed to join a league"}</span>
                </Link>
                <div className="my-1 border-t border-white/10" />
                <Link href="/schedule" className={item}>My schedule</Link>
                <Link href="/live" className={item}>Live games<span className="size-2 rounded-full bg-cardinal" aria-hidden="true" /></Link>
                {(staff || pending > 0) && <Link href="/requests" className={item}>Player requests{pending > 0 && <span className="rounded-full bg-cardinal px-2 text-xs font-black text-white">{pending}</span>}</Link>}
                {admin && <Link href="/admin" className={item}>Admin</Link>}
                <div className="my-1 border-t border-white/10" />
                <form action={signOut}><button className={`${item} w-full text-left`}>Sign out</button></form>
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
