"use client";
import { useState } from "react";

const KINDS = [["", "Everything"], ["league", "Leagues"], ["tournament", "Tournaments"], ["pickup", "Pickup games"]] as const;

export default function Finder({ initial }: { initial: { mode: string; zip: string; q: string; miles: number; kind: string } }) {
  const [mode, setMode] = useState(initial.mode === "name" ? "name" : "zip");
  const [miles, setMiles] = useState(initial.miles);
  const [kind, setKind] = useState(initial.kind);
  const fill = `${((miles - 5) / (150 - 5)) * 100}%`;
  const field = "mt-2 w-full rounded-2xl bg-white/[.06] border border-white/10 px-5 py-4 text-white placeholder:text-white/30 outline-none focus:border-gold/70 focus:bg-white/[.09] transition-colors";

  return (
    <form action="/#results" className="glass rounded-[28px] border border-white/10 p-6 sm:p-7 text-white relative z-10">
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="kind" value={kind} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display font-extrabold text-3xl sm:text-4xl">Find my league</h2>
        <div role="tablist" aria-label="Search by" className="inline-flex rounded-full border border-white/10 bg-black/20 p-1 text-sm font-semibold">
          {[["zip", "Zip code"], ["name", "League name"]].map(([v, label]) => (
            <button key={v} type="button" role="tab" aria-selected={mode === v} onClick={() => setMode(v)}
              className={`rounded-full px-4 py-2 transition-colors ${mode === v ? "bg-white text-night" : "text-white/60 hover:text-white"}`}>{label}</button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-6 md:grid-cols-[1fr_1.15fr] md:items-end">
        {mode === "zip" ? (
          <label className="block"><span className="text-sm font-semibold text-white/60">Your zip code</span>
            <input name="zip" defaultValue={initial.zip} inputMode="numeric" maxLength={5} required placeholder="19020" autoComplete="postal-code" className={`${field} font-display text-2xl font-bold tracking-wider`} /></label>
        ) : (
          <label className="block"><span className="text-sm font-semibold text-white/60">League name or town</span>
            <input name="q" defaultValue={initial.q} required placeholder="Demo League, Bensalem…" className={`${field} text-xl font-semibold`} /></label>
        )}
        <div className={mode === "zip" ? "" : "opacity-30 pointer-events-none"} aria-hidden={mode !== "zip"}>
          <div className="flex items-baseline justify-between">
            <label htmlFor="miles" className="text-sm font-semibold text-white/60">How far will you drive?</label>
            <span className="font-display font-extrabold text-4xl gold-metal tabular-nums">{miles} mi</span>
          </div>
          <input id="miles" name="miles" type="range" min={5} max={150} step={5} value={miles}
            onChange={(e) => setMiles(Number(e.target.value))} className="range range-dark mt-3" style={{ ["--fill" as string]: fill }} />
          <div className="mt-1.5 flex justify-between text-xs text-white/35 font-semibold"><span>5 mi</span><span>150 mi</span></div>
        </div>
      </div>

      <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
        <div className="flex flex-wrap gap-2" aria-label="Show">
          {KINDS.map(([v, label]) => (
            <button key={v} type="button" aria-pressed={kind === v} onClick={() => setKind(v)}
              className={`rounded-full px-4 py-2 text-sm font-semibold border transition-colors ${kind === v ? "bg-gold text-night border-gold" : "border-white/15 text-white/70 hover:border-white/40 hover:text-white"}`}>{label}</button>
          ))}
        </div>
        <button className="rounded-full bg-gold text-night px-10 py-4 text-lg font-bold shadow-[0_10px_40px_-8px_rgba(255,194,46,.6)] hover:bg-white active:scale-[.98] transition">Search</button>
      </div>
    </form>
  );
}
