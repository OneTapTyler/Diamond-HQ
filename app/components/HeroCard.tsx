"use client";
import HoloCard from "./rb/HoloCard";

export default function HeroCard() {
  return (
    <div className="rotate-[5deg]">
      <HoloCard image="/player-card.jpg" alt="Example Diamond HQ player card: Mike Russo, shortstop, .438 average, 12 home runs, 41 RBI" preset="gold" foilColor="#ffd25e" intensity={0.55} width={300} radius={18} tiltMax={16} glare={0.45} backImage={undefined} style={undefined} />
    </div>
  );
}
