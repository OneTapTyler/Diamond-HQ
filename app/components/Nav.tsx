import Link from "next/link";
import { currentUser } from "@/lib/supabase";
import { signOut } from "@/app/login/actions";

export default async function Nav() {
  const user = await currentUser();
  return (
    <header className="bg-navy text-chalk">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="font-black text-xl tracking-tight">
          <span className="text-clay">◆</span> Diamond HQ
        </Link>
        <nav className="flex items-center gap-4 text-sm font-semibold">
          <Link href="/leagues/new" className="hidden sm:inline hover:text-clay">Sign up your league</Link>
          {user ? (
            <form action={signOut}>
              <button className="rounded-full border border-chalk/30 px-4 py-1.5 hover:bg-chalk/10">Sign out</button>
            </form>
          ) : (
            <Link href="/login" className="rounded-full bg-clay px-4 py-1.5 hover:brightness-110">Log in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
