"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { swapSpots, substitute, addToLineup, removeFromLineup } from "@/app/book/lineup-actions";

type P = { id: number; name: string; number: string | null };

export default function LineupBox({ gameId, teamId, teamName, path, editable, inning, order, bench, upNext }: {
  gameId: number; teamId: number; teamName: string; path: string; editable: boolean; inning: number;
  order: P[]; bench: P[]; upNext: number | null;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [picked, setPicked] = useState<number | null>(null); // slot index (0-based) picked for a swap
  const [subFor, setSubFor] = useState<number | null>(null);
  const [subPick, setSubPick] = useState<number | "">("");
  const [addPick, setAddPick] = useState<number | "">("");
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const ids = order.map((p) => p.id);
  const run = (fn: () => Promise<{ error?: string } | { ok: boolean }>) => start(async () => {
    const r = await fn();
    if (r && "error" in r && r.error) setError(r.error); else { setError(null); router.refresh(); }
  });

  function tap(i: number) {
    if (!editing) return;
    if (picked === null) { setPicked(i); return; }
    if (picked === i) { setPicked(null); return; }
    const a = picked + 1, b = i + 1;
    setPicked(null);
    run(() => swapSpots(gameId, teamId, ids, a, b, path));
  }

  return (
    <section className="rounded-3xl glass border border-white/15 p-5" aria-labelledby={`lineup-${teamId}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 id={`lineup-${teamId}`} className="font-display font-extrabold text-2xl">Batting order <span className="text-white/50 font-semibold text-lg">{teamName}</span></h2>
        {editable && (
          <button type="button" onClick={() => { setEditing(!editing); setPicked(null); setSubFor(null); }}
            className={`rounded-full px-4 py-2 text-sm font-bold ${editing ? "bg-gold text-night" : "bg-white/10 hover:bg-white/20"}`}>{editing ? "Done" : "Edit"}</button>
        )}
      </div>
      {editing && <p className="mt-2 text-sm text-white/60" role="status">{picked === null ? "Tap a player, then tap another to swap their spots." : `Now tap who ${order[picked]?.name} swaps with.`}</p>}
      {error && <p role="alert" className="mt-3 rounded-xl bg-cardinal/20 border border-cardinal px-4 py-2 text-sm font-semibold">{error}</p>}

      <ol className="mt-4 space-y-1.5" aria-busy={busy}>
        {order.map((p, i) => (
          <li key={`${p.id}-${i}`}>
            <div className={`flex items-center gap-2 rounded-xl ${picked === i ? "ring-2 ring-gold bg-gold/15" : p.id === upNext && !editing ? "bg-royal/40" : "bg-white/5"}`}>
              <button type="button" disabled={!editing || busy} onClick={() => tap(i)} aria-pressed={editing ? picked === i : undefined}
                className="flex-1 flex items-center gap-3 px-3 py-2.5 text-left disabled:cursor-default">
                <span className="w-6 text-right font-display font-black text-xl text-white/45">{i + 1}</span>
                <span className="font-semibold">{p.name}{p.number && <span className="font-normal text-white/50"> #{p.number}</span>}</span>
                {p.id === upNext && !editing && <span className="ml-auto mr-1 rounded-full bg-gold px-2 py-0.5 text-xs font-black text-night">UP NEXT</span>}
              </button>
              {editing && (
                <div className="flex gap-1 pr-2">
                  <button type="button" disabled={busy || !bench.length} onClick={() => { setSubFor(subFor === i ? null : i); setSubPick(""); }} className="rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-bold hover:bg-white/20 disabled:opacity-40">Sub</button>
                  <button type="button" disabled={busy} onClick={() => run(() => removeFromLineup(gameId, teamId, ids, i + 1, inning, path))} className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-white/60 hover:text-white">Left game</button>
                </div>
              )}
            </div>
            {editing && subFor === i && (
              <div className="mt-1.5 flex gap-2 pl-10">
                <label className="flex-1"><span className="sr-only">Who subs in for {p.name}?</span>
                  <select value={subPick} onChange={(e) => setSubPick(Number(e.target.value))} className="w-full rounded-xl bg-night border border-white/20 px-3 py-2">
                    <option value="" disabled>Who subs in for {p.name}?</option>
                    {bench.map((b) => <option key={b.id} value={b.id}>{b.name}{b.number ? ` #${b.number}` : ""}</option>)}
                  </select></label>
                <button type="button" disabled={!subPick || busy} onClick={() => { const inP = Number(subPick); setSubFor(null); run(() => substitute(gameId, teamId, ids, i + 1, inP, inning, path)); }}
                  className="rounded-xl bg-gold text-night px-4 py-2 font-bold disabled:opacity-50">Sub in</button>
              </div>
            )}
          </li>
        ))}
        {!order.length && <li className="text-white/55">No players yet.</li>}
      </ol>

      {editing && bench.length > 0 && (
        <div className="mt-4 flex gap-2 border-t border-white/10 pt-4">
          <label className="flex-1"><span className="sr-only">Add a player to the end of the order</span>
            <select value={addPick} onChange={(e) => setAddPick(Number(e.target.value))} className="w-full rounded-xl bg-night border border-white/20 px-3 py-2">
              <option value="" disabled>Add a late arrival…</option>
              {bench.map((b) => <option key={b.id} value={b.id}>{b.name}{b.number ? ` #${b.number}` : ""}</option>)}
            </select></label>
          <button type="button" disabled={!addPick || busy} onClick={() => { const pl = Number(addPick); setAddPick(""); run(() => addToLineup(gameId, teamId, ids, pl, path)); }}
            className="rounded-xl bg-white/10 px-4 py-2 font-bold hover:bg-white/20 disabled:opacity-50">Add</button>
        </div>
      )}
      {!editing && bench.length > 0 && <p className="mt-3 text-sm text-white/50">Bench: {bench.map((b) => b.name).join(", ")}</p>}
    </section>
  );
}
