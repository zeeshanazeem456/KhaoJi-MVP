"use client";
import { Star } from "lucide-react";

/** Read-only rating line: ★ 4.8 (125), or ★ New when nobody has rated yet. */
export function Rating({ avg, count, reviews = false, className = "" }: { avg: number; count: number; reviews?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm ${className}`}>
      <Star size={16} className="fill-star text-star" aria-hidden />
      {count ? (
        <span>
          <span className="font-medium">{Number(avg).toFixed(1)}</span>{" "}
          <span className="text-ink-muted">({count}{reviews && ` review${count === 1 ? "" : "s"}`})</span>
        </span>
      ) : (
        <span className="font-medium">New</span>
      )}
    </span>
  );
}

/** Five stars filled up to `value`. */
export function StarRow({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} className={n <= Math.round(value) ? "fill-star text-star" : "fill-line text-line"} aria-hidden />)}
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
