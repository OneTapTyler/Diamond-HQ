import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase";
import { setCommissioner } from "@/app/manage/actions";

type SP = Promise<{ error?: string; notice?: string }>;
export const metadata: Metadata = { title: "Admin | Diamond HQ" };

async function Admin({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");
  const { data: isAdmin } = await supabase.rpc("is_site_admin");
  if (!isAdmin) return <p className="mt-8 text-white/70">This page is only for Diamond HQ admins.</p>;

  const { data: leagues } = await supabase.from("leagues").select("id, name, slug, city, state, commissioner_id").order("name");
  const ids = [...new Set((leagues ?? []).map((l) => l.commissioner_id).filter(Boolean))] as string[];
  const { data: profiles } = await supabase.from("profiles").select("id, display_name").in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const nameOf = (id: string | null) => (id ? (profiles ?? []).find((p) => p.id === id)?.display_name ?? "Player without a profile name" : "Not chosen yet");

  return (
    <>
      <p className="mt-2 text-white/60">Pick the commissioner for each league. The commissioner names up to 3 managers per team.</p>
      {sp.error && <p role="alert" className="mt-5 rounded-2xl bg-cardinal/20 border border-cardinal px-5 py-3 font-semibold">{sp.error}</p>}
      {sp.notice && <p role="status" className="mt-5 rounded-2xl bg-white/10 border border-white/20 px-5 py-3 font-semibold">{sp.notice}</p>}
      <ul className="mt-8 space-y-4">
        {(leagues ?? []).map((l) => (
          <li key={l.id} className="rounded-3xl glass border border-white/15 p-5 grid gap-4 md:grid-cols-[1fr_1.2fr] md:items-center">
            <div>
              <Link href={`/${l.slug ?? l.id}`} className="font-display font-extrabold text-2xl hover:text-gold">{l.name}</Link>
              <p className="text-sm text-white/55">{l.city}, {l.state} · Commissioner: <span className="font-semibold text-white/80">{nameOf(l.commissioner_id)}</span></p>
              <Link href={`/${l.slug ?? l.id}/manage`} className="mt-1 inline-block text-sm underline">Managers and book access</Link>
            </div>
            <form action={setCommissioner} className="flex flex-col sm:flex-row gap-2">
              <input type="hidden" name="league_id" value={l.id} /><input type="hidden" name="path" value="/admin" />
              <label className="flex-1"><span className="sr-only">New commissioner’s email for {l.name}</span>
                <input type="email" name="email" required placeholder="New commissioner’s email" className="w-full rounded-xl bg-night border border-white/20 px-4 py-3" /></label>
              <button className="rounded-xl bg-gold text-night font-bold px-5 py-3 hover:bg-white">Set commissioner</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function AdminPage({ searchParams }: { searchParams: SP }) {
  return (
    <div className="bg-night text-white min-h-screen">
      <div className="max-w-5xl mx-auto px-5 pt-32 pb-24">
        <h1 className="font-display font-black italic text-5xl sm:text-6xl leading-none">Diamond HQ admin</h1>
        <Suspense fallback={<div className="mt-8 h-64 rounded-3xl bg-white/5" />}><Admin searchParams={searchParams} /></Suspense>
      </div>
    </div>
  );
}
