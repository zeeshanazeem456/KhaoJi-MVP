/** Round restaurant logo. Without an uploaded one, draws gold initials on black like the team design. */
export function RestaurantLogo({ name, src, size, className = "" }: { name: string; src?: string | null; size: number; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={`${name} logo`} width={size} height={size} className={`shrink-0 rounded-full bg-white object-cover ${className}`} style={{ width: size, height: size }} />;
  }
  const words = name.replace(/['’]s\b/gi, "").split(/\s+/).filter(Boolean);
  const initials = (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
  return (
    <span
      role="img"
      aria-label={`${name} logo`}
      className={`flex shrink-0 flex-col items-center justify-center overflow-hidden rounded-full border-2 border-[#E9C987] bg-[#0E0D0C] text-[#E2B65F] ${className}`}
      style={{ width: size, height: size, fontFamily: 'Georgia, "Times New Roman", "Noto Serif", serif' }}
    >
      <span aria-hidden className="leading-none" style={{ fontSize: size * 0.36, letterSpacing: "-.02em" }}>{initials}</span>
      {size >= 72 && <span aria-hidden className="mt-1 max-w-[82%] truncate leading-tight" style={{ fontSize: Math.max(9, size * 0.115) }}>{name}</span>}
    </span>
  );
}
