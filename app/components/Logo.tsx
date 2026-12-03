// Diamond HQ mark: a gold diamond (the infield) with a softball ripping through it, trailing speed lines.
export function LogoMark({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="dq-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff1b8" /><stop offset=".45" stopColor="#ffc22e" /><stop offset="1" stopColor="#c98a00" /></linearGradient>
        <radialGradient id="dq-ball" cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#fbff9a" /><stop offset=".6" stopColor="#e6f22c" /><stop offset="1" stopColor="#a3b10d" /></radialGradient>
      </defs>
      <g fill="url(#dq-gold)">
        <rect x="2" y="25" width="18" height="3.4" rx="1.7" transform="skewX(-20)" opacity=".55" />
        <rect x="6" y="31" width="14" height="3.4" rx="1.7" transform="skewX(-20)" opacity=".8" />
        <rect x="10" y="37" width="10" height="3.4" rx="1.7" transform="skewX(-20)" />
      </g>
      <rect x="21" y="13" width="30" height="30" rx="4" transform="rotate(45 36 28)" fill="none" stroke="url(#dq-gold)" strokeWidth="6" />
      <circle cx="42" cy="22" r="11" fill="url(#dq-ball)" />
      <path d="M35.5 15.5c3.5 4 3.5 9.5 0 13M48.5 15.5c-3.5 4-3.5 9.5 0 13" fill="none" stroke="#d42b2b" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display font-black italic uppercase tracking-tight leading-none inline-block -skew-x-6 ${className}`}>
      Diamond<span className="text-gold ml-[.2em]">HQ</span>
    </span>
  );
}

export default function Logo({ light = true }: { light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 ${light ? "text-white" : "text-ink"}`}>
      <LogoMark size={38} />
      <Wordmark className="text-2xl" />
    </span>
  );
}
