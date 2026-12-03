import Image from "next/image";

// The official Diamond HQ crest (crown, diamond, "Men's Softball League").
export function Crest({ height = 56, className = "", priority = false }: { height?: number; className?: string; priority?: boolean }) {
  const width = Math.round(height * (512 / 622));
  return <Image src="/diamond-hq-logo.png" alt="Diamond HQ" width={width} height={height} priority={priority} className={className} />;
}

export default function Logo() {
  return <Crest height={58} priority className="drop-shadow-[0_4px_14px_rgba(255,194,46,.25)]" />;
}
