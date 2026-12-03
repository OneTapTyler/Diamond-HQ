"use client";
import { useState } from "react";

const KINDS = [["", "Everything"], ["league", "Leagues"], ["tournament", "Tournaments"], ["pickup", "Pickup games"]] as const;

export default function Finder({ initial }: { initial: { mode: string; zip: string; q: string; miles: number; kind: string } }) {
  const [mode, setMode] = useState(initial.mode === "name" ? "name" : "zip");
  const [miles, setMiles] = useState(initial.miles);
  const [kind, setKind] = useState(initial.kind);
  const fill = `${((miles - 5) / (150 - 5)) * 100}%`;

  return (
    <form action="/#results" className="rounded-3xl bg-white p-5 sm:p-7 shadow-[0_25px_60px_-20px_rgba(10,18,56,.45)] ring-1 ring-ink/5">
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="kind" value={kind} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display font-extrabold text-3xl">Find my league</h2>
        <div role="tablist" aria-label="Search by" className="inline-flex rounded-full bg-chalk p-1 text-sm font-semibold">
          {[["zip", "Zip code"], ["name", "League name"]].map(([v, label]) => (
            <button key={v} type="button" role="tab" aria-selected={mode === v} onClick={() => setMode(v)}
              className={`rounded-full px-4 py-2 transition-colors ${mode === v ? "bg-ink text-white" : "text-ink/60 hover:text-ink"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-[1fr_1.1fr] md:items-end">
        {mode === "zip" ? (
          <label className="block">
            <span className="text-sm font-semibold text-ink/70">Your zip code</span>
            <input name="zip" defaultValue={initial.zip} inputMode="numeric" maxLength={5} required placeholder="19020" autoComplete="postal-code"
              className="mt-1.5 w-full rounded-2xl bg-chalk px-5 py-4 text-2xl font-display font-bold tracking-wide outline-none ring-2 ring-transparent focus:ring-royal" />
          </label>
        ) : (
          <label className="block">
            <span className="text-sm font-semibold text-ink/70">League name or town</span>
            <input name="q" defaultValue={initial.q} required placeholder="Neshaminy, Philadelphia…"
              className="mt-1.5 w-full rounded-2xl bg-chalk px-5 py-4 text-xl font-semibold outline-none ring-2 ring-transparent focus:ring-royal" />
          </label>
        )}

        <div className={mode === "zip" ? "" : "opacity-40 pointer-events-none"} aria-hidden={mode !== "zip"}>
          <div className="flex items-baseline justify-between">
            <label htmlFor="miles" className="text-sm font-semibold text-ink/70">How far will you drive?</label>
            <span className="font-display font-extrabold text-3xl text-royal tabular-nums">{miles} mi</span>
          </div>
          <input id="miles" name="miles" type="range" min={5} max={150} step={5} value={miles}
            onChange={(e) => setMiles(Number(e.target.value))} className="range mt-3" style={{ ["--fill" as string]: fill }} />
          <div className="mt-1 flex justify-between text-xs text-ink/40 font-semibold"><span>5 mi</span><span>150 mi</span></div>
        </div>
      </div>

      <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
        <div className="flex flex-wrap gap-2" aria-label="Show">
          {KINDS.map(([v, label]) => (
            <button key={v} type="button" aria-pressed={kind === v} onClick={() => setKind(v)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 transition-colors ${kind === v ? "bg-royal text-white ring-royal" : "ring-ink/15 text-ink/70 hover:ring-ink/40"}`}>
              {label}
            </button>
          ))}
        </div>
        <button className="rounded-full bg-cardinal px-9 py-4 text-lg font-bold text-white hover:bg-[#c81d2e] active:scale-[.98] transition">
          Search
        </button>
      </div>
    </form>
  );
}
