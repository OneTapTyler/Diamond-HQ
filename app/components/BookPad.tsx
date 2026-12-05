"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { recordPlay, addTestPlayer } from "@/app/book/actions";
import { type Bases, PRIMARY, MORE, LABEL, suggest, resolve, isOut, runnersOn } from "@/lib/book";

type Player = { id: number; name: string; number: string | null };

export type BookPadProps = {
  gameId: number; side: "home" | "away"; path: string; battingTeamId: number;
  inning: number; half: "top" | "bottom"; outs: number; bases: Bases;
  battingName: string; awayName: string; homeName: string; awayRuns: number; homeRuns: number;
  players: Player[]; names: Record<number, string>; nextBatter: number | null;
};

const ordinal = (n: number) => n + (["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th");
const short = (s: string) => (s.length > 14 ? s.split(" ").map((w, i) => (i === 0 ? w : w[0] + ".")).join(" ") : s);

function Field({ bases, names, batter }: { bases: Bases; names: Record<number, string>; batter: string }) {
  const spots = [
    { key: "second", x: 200, y: 92, id: bases.second, label: "2nd" },
    { key: "third", x: 92, y: 200, id: bases.third, label: "3rd" },
    { key: "first", x: 308, y: 200, id: bases.first, label: "1st" },
  ] as const;
  const desc = spots.filter((s) => s.id !== null).map((s) => `${names[s.id!]} on ${s.label}`).join(", ");
  return (
    <svg viewBox="0 0 400 360" className="w-full max-w-md mx-auto" role="img" aria-label={`${batter} batting. ${desc || "Bases empty"}.`}>
      <path d="M200 340 L20 160 A255 255 0 0 1 380 160 Z" fill="#1f7a3a" />
      <path d="M200 340 L20 160 A255 255 0 0 1 380 160 Z" fill="url(#stripes)" opacity=".25" />
      <defs><pattern id="stripes" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="20" height="40" fill="#fff" opacity=".08" /></pattern></defs>
      <path d="M200 322 L318 200 L200 80 L82 200 Z" fill="#b7793f" />
      <path d="M200 296 L292 200 L200 108 L108 200 Z" fill="#2a8a45" />
      <circle cx="200" cy="200" r="16" fill="#b7793f" />
      <path d="M200 322 L20 160 M200 322 L380 160" stroke="#fff" strokeWidth="2" opacity=".85" />
      {spots.map((s) => (
        <g key={s.key}>
          <rect x={s.x - 13} y={s.y - 13} width="26" height="26" transform={`rotate(45 ${s.x} ${s.y})`} fill={s.id !== null ? "#ffc22e" : "#fff"} stroke={s.id !== null ? "#fff" : "none"} strokeWidth="3" />
          {s.id !== null && (
            <g>
              <rect x={s.x - 62} y={s.y + (s.key === "second" ? -56 : 20)} width="124" height="30" rx="15" fill="#060a1f" opacity=".9" />
              <text x={s.x} y={s.y + (s.key === "second" ? -36 : 40)} textAnchor="middle" fontSize="16" fontWeight="700" fill="#fff">{short(names[s.id] ?? "Runner")}</text>
            </g>
          )}
        </g>
      ))}
      <path d="M190 318 h20 v8 l-10 10 l-10 -10 Z" fill="#fff" />
      <rect x="120" y="288" width="160" height="30" rx="15" fill="#ffc22e" />
      <text x="200" y="309" textAnchor="middle" fontSize="16" fontWeight="800" fill="#060a1f">{short(batter)}</text>
    </svg>
  );
}

export default function BookPad(p: BookPadProps) {
  const router = useRouter();
  const [batter, setBatter] = useState<number | null>(p.nextBatter ?? p.players[0]?.id ?? null);
  const [more, setMore] = useState(false);
  const [ask, setAsk] = useState<{ code: string; scored: Set<number> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, start] = useTransition();
  const batterName = batter ? p.names[batter] ?? "Batter" : "Pick a batter";
  const runners = useMemo(() => runnersOn(p.bases), [p.bases]);
  const baseOf = (id: number) => (p.bases.third === id ? "3rd" : p.bases.second === id ? "2nd" : "1st");

  function save(code: string, scorers: number[]) {
    if (!batter) { setError("Pick who’s batting first."); return; }
    const { bases, scored } = resolve(p.bases, code, batter, scorers);
    scorers = scored;
    const outs = p.outs + (isOut(code) ? 1 : 0);
    setError(null);
    start(async () => {
      const r = await recordPlay({ gameId: p.gameId, side: p.side, batterId: batter, result: code, scorers, bases, outs, path: p.path });
      if (r?.error) { setError(r.error); return; }
      setAsk(null); setMore(false);
      router.refresh();
    });
  }

  function tap(code: string) {
    if (!batter) { setError("Pick who’s batting first."); return; }
    const s = suggest(p.bases, code, batter);
    if (s.ask) setAsk({ code, scored: new Set(s.scorers) });
    else save(code, s.scorers);
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-[1fr_auto] items-center gap-4 rounded-2xl bg-white/5 border border-white/10 px-5 py-3">
        <div className="tabular-nums">
          <p className="flex justify-between font-display font-extrabold text-xl"><span>{p.awayName}</span><span>{p.awayRuns}</span></p>
          <p className="flex justify-between font-display font-extrabold text-xl"><span>{p.homeName}</span><span>{p.homeRuns}</span></p>
        </div>
        <div className="text-right">
          <p className="font-bold">{p.half === "top" ? "Top" : "Bot"} {ordinal(p.inning)}</p>
          <p className="mt-1 flex items-center justify-end gap-1.5" aria-label={`${p.outs} ${p.outs === 1 ? "out" : "outs"}`}>
            {[0, 1].map((i) => <span key={i} className={`size-3.5 rounded-full ${i < p.outs ? "bg-cardinal" : "bg-white/15 ring-1 ring-white/30"}`} />)}
            <span className="ml-1 text-sm text-white/60">{p.outs} out</span>
          </p>
        </div>
      </div>

      <Field bases={p.bases} names={p.names} batter={batterName} />

      <label className="block">
        <span className="text-sm font-semibold text-white/60">At bat for {p.battingName}</span>
        <select value={batter ?? ""} onChange={(e) => setBatter(Number(e.target.value))} className="mt-1 w-full rounded-xl bg-night border border-white/20 px-4 py-3 text-lg font-semibold">
          {!p.players.length && <option value="">No players on this roster yet</option>}
          {p.players.map((pl) => <option key={pl.id} value={pl.id}>{pl.name}{pl.number ? ` #${pl.number}` : ""}{pl.id === p.nextBatter ? " (up next)" : ""}</option>)}
        </select>
      </label>

      <button type="button" disabled={saving} onClick={() => start(async () => {
          const r = await addTestPlayer(p.battingTeamId, p.path);
          if (r?.error) { setError(r.error); return; }
          if (r?.id) setBatter(r.id);
          router.refresh();
        })}
        className="w-full rounded-xl border border-dashed border-white/30 px-4 py-3 font-bold text-white/80 hover:bg-white/10 disabled:opacity-50">
        + Add test player <span className="font-normal text-white/50">(deleted after 1 day)</span>
      </button>

      {error && <p role="alert" className="rounded-xl bg-cardinal/20 border border-cardinal px-4 py-3 font-semibold">{error}</p>}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5" aria-busy={saving}>
        {PRIMARY.map(([code, label]) => (
          <button key={code} type="button" disabled={saving || !batter} onClick={() => tap(code)}
            className={`min-h-16 rounded-2xl px-3 py-4 text-lg font-extrabold transition-colors disabled:opacity-50 ${isOut(code) ? "bg-white/10 hover:bg-white/20" : code === "HR" ? "bg-gold text-night hover:bg-white" : "bg-royal hover:brightness-110"}`}>{label}</button>
        ))}
      </div>
      <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="text-sm font-semibold text-white/60 underline underline-offset-4">{more ? "Fewer options" : "More: sac fly, reached on error"}</button>
      {more && (
        <div className="grid grid-cols-2 gap-2.5">
          {MORE.map(([code, label]) => <button key={code} type="button" disabled={saving || !batter} onClick={() => tap(code)} className="min-h-14 rounded-2xl bg-white/10 px-3 py-3 font-bold hover:bg-white/20 disabled:opacity-50">{label}</button>)}
        </div>
      )}

      {ask && (
        <div role="dialog" aria-modal="true" aria-labelledby="ask-title" className="fixed inset-0 z-50 grid place-items-end sm:place-items-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-3xl bg-ink border border-white/15 p-6">
            <h2 id="ask-title" className="font-display font-black italic text-3xl">{LABEL[ask.code]}. Did anyone score?</h2>
            <p className="mt-1 text-white/60">Tap each runner who crossed home. Each one is an RBI for {short(batterName)}.</p>
            <ul className="mt-5 space-y-2">
              {runners.map((id) => {
                const on = ask.scored.has(id);
                return (
                  <li key={id}>
                    <button type="button" aria-pressed={on} onClick={() => { const s = new Set(ask.scored); if (on) s.delete(id); else s.add(id); setAsk({ ...ask, scored: s }); }}
                      className={`w-full flex items-center justify-between rounded-2xl px-5 py-4 text-left font-bold ${on ? "bg-gold text-night" : "bg-white/10"}`}>
                      <span>{p.names[id]} <span className={`font-normal ${on ? "text-night/70" : "text-white/50"}`}>from {baseOf(id)}</span></span>
                      <span>{on ? "Scored ✓" : "Didn’t score"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="mt-6 grid grid-cols-[1fr_auto] gap-2">
              <button type="button" disabled={saving} onClick={() => save(ask.code, [...ask.scored])} className="rounded-2xl bg-gold text-night font-extrabold text-lg px-5 py-4 hover:bg-white disabled:opacity-50">
                {saving ? "Saving…" : `Next batter (${ask.scored.size} RBI)`}</button>
              <button type="button" onClick={() => setAsk(null)} className="rounded-2xl bg-white/10 px-5 py-4 font-bold">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
