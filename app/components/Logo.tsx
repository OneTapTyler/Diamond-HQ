export default function Logo({ light = true }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="6" y="6" width="20" height="20" rx="2" transform="rotate(45 16 16)" fill="#ffc22e" />
        <rect x="11" y="11" width="10" height="10" rx="1" transform="rotate(45 16 16)" fill={light ? "#0e1f7a" : "#1636d6"} />
      </svg>
      <span className={`font-display font-extrabold text-2xl leading-none ${light ? "text-white" : "text-ink"}`}>
        Diamond HQ
      </span>
    </span>
  );
}
