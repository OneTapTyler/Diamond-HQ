import Link from "next/link";
import { supabaseServer } from "@/lib/supabase";
import { signOut } from "@/app/login/actions";
import Logo from "./Logo";

export default async function Nav() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  let name: string | null = null;
  if (user) {
    const { data } = await supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle();
    name = data?.display_name ?? null;
  }
  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-night/70 backdrop-blur-md border-b border-white/10">
      <div className="max-w-6xl mx-auto px-5 h-[72px] flex items-center justify-between">
        <Link href="/" aria-label="Diamond HQ home"><Logo /></Link>
        <nav className="flex items-center gap-1 sm:gap-6 text-sm font-semibold text-white/85">
          <Link href="/#find" className="hidden md:inline hover:text-white">Find a league</Link>
          <Link href="/?kind=tournament#find" className="hidden md:inline hover:text-white">Tournaments</Link>
          <Link href="/?kind=pickup#find" className="hidden md:inline hover:text-white">Pickup games</Link>
          {user ? (
            <>
              <Link href={name ? `/players/${user.id}` : "/profile"} className="rounded-full bg-white/10 px-4 py-2 hover:bg-white/20">{name ?? "Finish your profile"}</Link>
              <form action={signOut}><button className="px-3 py-2 hover:text-white">Sign out</button></form>
            </>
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
