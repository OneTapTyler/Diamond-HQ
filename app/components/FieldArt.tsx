// Infield lines in perspective, plus a few softballs drifting under the lights.
const balls = [
  { left: "8%", top: "26%", size: 34, delay: "0s" },
  { left: "86%", top: "20%", size: 22, delay: "-2s" },
  { left: "90%", top: "68%", size: 44, delay: "-4s" },
  { left: "14%", top: "72%", size: 18, delay: "-1s" },
];

export default function FieldArt() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <svg className="absolute left-1/2 top-[18%] w-[1500px] -translate-x-1/2 opacity-[.22]" viewBox="0 0 1500 700" fill="none">
        <path d="M750 40 L1460 520 L750 690 L40 520 Z" stroke="url(#fa)" strokeWidth="2" />
        <path d="M750 210 L1080 430 L750 520 L420 430 Z" stroke="url(#fa)" strokeWidth="1.5" />
        <ellipse cx="750" cy="430" rx="40" ry="14" stroke="url(#fa)" strokeWidth="1.5" />
        <defs><linearGradient id="fa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffc22e" /><stop offset="1" stopColor="#ffc22e" stopOpacity="0" /></linearGradient></defs>
      </svg>
      {balls.map((b, i) => (
        <svg key={i} className="absolute float-ball" style={{ left: b.left, top: b.top, width: b.size, height: b.size, animationDelay: b.delay }} viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="46" fill="#e6f22c" />
          <path d="M22 14c14 18 14 54 0 72M78 14c-14 18-14 54 0 72" fill="none" stroke="#d42b2b" strokeWidth="5" strokeDasharray="2 7" />
        </svg>
      ))}
    </div>
  );
}
