"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { LogoMark, Wordmark } from "./Logo";

// Plays once per visit: the ball rips through the diamond, the wordmark lands, then the curtain lifts.
export default function Intro() {
  const [show, setShow] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem("dhq-intro") === "1"; } catch {}
    if (seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setShow(true);
  }, []);

  useEffect(() => {
    if (!show || !root.current) return;
    try { sessionStorage.setItem("dhq-intro", "1"); } catch {}
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: () => setShow(false) });
      tl.from(".intro-mark", { scale: 0.4, rotate: -25, opacity: 0, duration: 0.7, ease: "back.out(1.8)" })
        .from(".intro-word", { x: -60, opacity: 0, duration: 0.5, ease: "power3.out" }, "-=0.25")
        .from(".intro-bar", { scaleX: 0, transformOrigin: "left", duration: 0.9, ease: "power2.inOut" }, "-=0.3")
        .to(".intro-inner", { y: -30, opacity: 0, duration: 0.35, ease: "power2.in" }, "+=0.15")
        .to(root.current, { yPercent: -100, duration: 0.6, ease: "power4.inOut" }, "-=0.1");
    }, root);
    return () => ctx.revert();
  }, [show]);

  if (!show) return null;
  return (
    <div ref={root} className="fixed inset-0 z-[100] grid place-items-center bg-[radial-gradient(60%_60%_at_50%_45%,#132a9e_0%,#060a1f_70%)]" aria-hidden="true">
      <div className="intro-inner flex flex-col items-center gap-5">
        <LogoMark size={140} className="intro-mark" />
        <Wordmark className="intro-word text-6xl text-white" />
        <span className="intro-bar block h-1 w-56 rounded-full bg-gradient-to-r from-gold to-white" />
      </div>
      <button onClick={() => setShow(false)} className="absolute bottom-6 right-6 rounded-full border border-white/20 px-4 py-2 text-sm text-white/70 hover:text-white">Skip intro</button>
    </div>
  );
}
