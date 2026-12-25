/** KhaoJi mark: a serving cloche moving fast, plus the wordmark. */
export function LogoMark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden className={className}>
      <g fill="currentColor">
        <rect x="22" y="9" width="6" height="4" rx="2" />
        <path d="M25 12c-9.4 0-17 6.9-17.6 16h35.2C42 18.9 34.4 12 25 12z" />
        <rect x="5" y="30" width="40" height="4.5" rx="2.25" />
        <rect x="1" y="19" width="7" height="3" rx="1.5" opacity=".9" />
        <rect x="0" y="24.5" width="5" height="3" rx="1.5" opacity=".7" />
      </g>
      <path d="M14 26.5c.6-4.2 3.6-7.5 7.6-8.6" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity=".85" />
    </svg>
  );
}

export function Logo({ className = "", size = 28, tone = "red" }: { className?: string; size?: number; tone?: "red" | "white" }) {
  const color = tone === "red" ? "text-red" : "text-white";
  return (
    <span className={`inline-flex items-center gap-1.5 ${color} ${className}`}>
      <LogoMark size={size} />
      <span className="font-bold tracking-tight" style={{ fontSize: size * 0.82 }}>
        KhaoJi
      </span>
    </span>
  );
}
