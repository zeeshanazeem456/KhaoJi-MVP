/** A rider in a red KhaoJi helmet, shown instead of a photo. */
export function RiderAvatar({ size = 72, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 80 80" width={size} height={size} aria-hidden className={`shrink-0 rounded-2xl ${className}`}>
      <rect width="80" height="80" fill="#C70C1F" />
      <path d="M10 84c0-16 13-24 30-24s30 8 30 24z" fill="#8F0E19" />
      <path d="M32 52h16v11c0 4-3.5 7-8 7s-8-3-8-7z" fill="#C98B62" />
      <path d="M22 36h36v9c0 11-8 18-18 18s-18-7-18-18z" fill="#E3A57A" />
      <path d="M22 47c1 11 8 17 18 17s17-6 18-17c-3 3-5 4-8 4-3-2-6-2.5-10-2.500S33 49 30 51c-3 0-5-1-8-4z" fill="#2B211D" />
      <path d="M35 55.500c3 1.8 7 1.8 10 0" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <circle cx="32.5" cy="42" r="2" fill="#2B211D" />
      <circle cx="47.5" cy="42" r="2" fill="#2B211D" />
      <path d="M17 37c0-15 10-25 23-25s23 10 23 25c-7-3-15-4-23-4s-16 1-23 4z" fill="#E11A2E" />
      <path d="M17 37c7-3 15-4 23-4s16 1 23 4v4c-7-3-15-4-23-4s-16 1-23 4z" fill="#8F0E19" />
      <path d="M36 12.300h8V33h-8z" fill="#fff" opacity=".92" />
    </svg>
  );
}
