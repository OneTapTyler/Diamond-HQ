"use client";
import { useState } from "react";

const KINDS = [["", "All"], ["league", "Leagues"], ["tournament", "Tournaments"], ["pickup", "Pickup"]] as const;

// One search bar: five digits searches by zip and distance, anything else searches by league name or town.
export default function Finder({ initial }: { initial: { mode: string; zip: string; q: string; miles: number; kind: string } }) {
  const [text, setText] = useState(initial.mode === "name" ? initial.q : initial.zip);
  const [miles, setMiles] = useState(initial.miles);
  const [kind, setKind] = useState(initial.kind);
  // Only a full five-digit number is a zip code. Anything shorter ("215") or with letters is a league name search.
  const isZip = /^\d{5}$/.test(text.trim());
  const distanceOn = isZip || text.trim() === "";
  const fill = `${((miles - 5) / (150 - 5)) * 100}%`;

  return (
    <form action="/#results" className="w-full max-w-3xl mx-auto">
      <input type="hidden" name="mode" value={isZip ? "zip" : "name"} />
      <input type="hidden" name={isZip ? "zip" : "q"} value={text.trim()} />
      <input type="hidden" name="kind" value={kind} />
      <div className="flex items-center gap-2 rounded-full bg-white p-2 pl-6 shadow-[0_0_0_6px_rgba(255,255,255,.06),0_30px_80px_-20px_rgba(22,54,214,.8)]">
        <svg className="size-6 shrink-0 text-royal" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
        <label htmlFor="find-text" className="sr-only">Zip code or league name</label>
        <input id="find-text" value={text} onChange={(e) => setText(e.target.value)} required autoComplete="off"
          placeholder="Enter your zip code or a league name"
          className="min-w-0 flex-1 bg-transparent py-3 text-lg sm:text-xl font-semibold text-night placeholder:text-night/40 outline-none" />
        <button className="shrink-0 rounded-full bg-gold px-5 sm:px-8 py-3.5 sm:py-4 font-display font-black italic uppercase text-lg sm:text-xl tracking-wide text-night hover:bg-[#ffd25e] active:scale-[.98] transition">
          <span className="hidden sm:inline">Find my league</span><span className="sm:hidden">Find</span>
        </button>
      </div>

      <div className="mt-6 flex flex-col md:flex-row items-center justify-center gap-x-8 gap-y-5">
        <div className={`flex items-center gap-4 transition-opacity ${distanceOn ? "" : "opacity-30"}`}>
          <label htmlFor="miles" className="text-sm font-semibold text-white/60 whitespace-nowrap">Within</label>
          <input id="miles" name="miles" type="range" min={5} max={150} step={5} value={miles} disabled={!distanceOn}
            onChange={(e) => setMiles(Number(e.target.value))} className="range range-dark w-48 sm:w-56" style={{ ["--fill" as string]: fill }} />
          <span className="font-display font-black italic text-2xl gold-metal tabular-nums whitespace-nowrap w-24 pr-2 overflow-visible">{miles} mi</span>
        </div>
        <div className="flex flex-wrap justify-center gap-2" aria-label="Show">
          {KINDS.map(([v, label]) => (
            <button key={v} type="button" aria-pressed={kind === v} onClick={() => setKind(v)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold border transition-colors ${kind === v ? "bg-white text-night border-white" : "border-white/20 text-white/70 hover:border-white/50 hover:text-white"}`}>{label}</button>
          ))}
        </div>
      </div>
    </form>
  );
}
