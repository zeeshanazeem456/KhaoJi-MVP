"use client";
import { Star } from "lucide-react";

/** Read-only rating line: ★ 4.6 (12) — or "New" when nobody has rated yet. */
export function Rating({ avg, count, className = "" }: { avg: number; count: number; className?: string }) {
  if (!count) return <span className={`chip bg-red-light text-red ${className}`}>New</span>;
  return (
    <span className={`inline-flex items-center gap-1 text-sm ${className}`}>
      <Star size={14} className="fill-star text-star" aria-hidden />
      <b className="font-semibold">{Number(avg).toFixed(1)}</b>
      <span className="text-ink-muted">({count})</span>
    </span>
  );
}

/** Tap-to-rate stars. */
export function StarInput({ value, onChange, label, size = 32 }: { value: number; onChange: (v: number) => void; label: string; size?: number }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onClick={() => onChange(n)}
          className="rounded-lg p-1 transition active:scale-90"
        >
          <Star size={size} className={n <= value ? "fill-star text-star" : "text-line"} strokeWidth={1.8} aria-hidden />
        </button>
      ))}
    </div>
  );
}
