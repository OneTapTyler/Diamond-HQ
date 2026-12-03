import { Suspense } from "react";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase";
import PageHero from "../components/PageHero";
import { saveProfile } from "./actions";

type SP = Promise<{ next?: string; error?: string }>;
const input = "w-full rounded-xl bg-chalk px-4 py-3.5 text-lg outline-none ring-2 ring-transparent focus:ring-royal";
const POSITIONS = ["Pitcher", "Catcher", "First base", "Second base", "Shortstop", "Third base", "Left field", "Left center", "Right center", "Right field", "Utility"];

async function ProfileForm({ searchParams }: { searchParams: SP }) {
  const { next = "", error } = await searchParams;
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?mode=signup&next=${encodeURIComponent("/profile")}`);
  const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();

  return (
    <form action={saveProfile} className="max-w-2xl mx-auto px-5 -mt-8 pb-24 relative">
      <div className="rounded-3xl bg-white p-7 shadow-[0_25px_60px_-20px_rgba(10,18,56,.4)] grid gap-5 sm:grid-cols-2">
        {error && <p className="sm:col-span-2 rounded-xl bg-cardinal/10 text-cardinal font-semibold px-4 py-3">{error}</p>}
        <input type="hidden" name="next" value={next} />
        <label className="block sm:col-span-2"><span className="text-sm font-semibold text-ink/70">Name on the lineup card</span>
          <input name="display_name" required defaultValue={p?.display_name ?? ""} placeholder="Mike Russo" className={input} /></label>
        <label className="block"><span className="text-sm font-semibold text-ink/70">Jersey number</span>
          <input name="jersey_number" maxLength={3} defaultValue={p?.jersey_number ?? ""} placeholder="24" className={input} /></label>
        <label className="block"><span className="text-sm font-semibold text-ink/70">Position</span>
          <select name="position" defaultValue={p?.position ?? ""} className={input}>
            <option value="">Choose one</option>{POSITIONS.map((x) => <option key={x}>{x}</option>)}
          </select></label>
        <label className="block"><span className="text-sm font-semibold text-ink/70">Bats</span>
          <select name="bats" defaultValue={p?.bats ?? ""} className={input}><option value="">Choose one</option><option>Right</option><option>Left</option><option>Switch</option></select></label>
        <label className="block"><span className="text-sm font-semibold text-ink/70">Throws</span>
          <select name="throws" defaultValue={p?.throws ?? ""} className={input}><option value="">Choose one</option><option>Right</option><option>Left</option></select></label>
        <label className="block sm:col-span-2"><span className="text-sm font-semibold text-ink/70">Hometown</span>
          <input name="hometown" defaultValue={p?.hometown ?? ""} placeholder="Bensalem, PA" className={input} /></label>
        <button className="sm:col-span-2 rounded-full bg-cardinal text-white py-4 text-lg font-bold hover:bg-[#c81d2e]">{p ? "Save profile" : "Create my profile"}</button>
      </div>
    </form>
  );
}

export default function ProfilePage({ searchParams }: { searchParams: SP }) {
  return (
    <>
      <PageHero title="Your player profile" sub="This is what teammates and other leagues see. Your stats from every league you join show up here." />
      <Suspense fallback={null}><ProfileForm searchParams={searchParams} /></Suspense>
    </>
  );
}
