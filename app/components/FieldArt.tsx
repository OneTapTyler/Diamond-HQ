// Infield lines in perspective, plus a few softballs drifting under the lights.

export default function FieldArt() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <svg className="absolute left-1/2 top-[18%] w-[1500px] -translate-x-1/2 opacity-[.22]" viewBox="0 0 1500 700" fill="none">
        <path d="M750 40 L1460 520 L750 690 L40 520 Z" stroke="url(#fa)" strokeWidth="2" />
        <path d="M750 210 L1080 430 L750 520 L420 430 Z" stroke="url(#fa)" strokeWidth="1.5" />
        <ellipse cx="750" cy="430" rx="40" ry="14" stroke="url(#fa)" strokeWidth="1.5" />
        <defs><linearGradient id="fa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffc22e" /><stop offset="1" stopColor="#ffc22e" stopOpacity="0" /></linearGradient></defs>
      </svg>
    </div>
  );
}
