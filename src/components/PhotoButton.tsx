"use client";
import { useRef, useState } from "react";
import { Camera, LoaderCircle } from "lucide-react";

/** Wraps any preview; clicking opens the file picker and calls onFile. */
export function PhotoButton({ onFile, label, children, className = "" }: { onFile: (f: File) => Promise<void>; label: string; children: React.ReactNode; className?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" aria-label={label} onClick={() => input.current?.click()} className={`group relative shrink-0 ${className}`} disabled={busy}>
      {children}
      <span className="absolute bottom-1 right-1 flex h-7 w-7 items-center justify-center rounded-full bg-white text-red shadow-card">
        {busy ? <LoaderCircle size={14} className="animate-spin" aria-hidden /> : <Camera size={14} aria-hidden />}
      </span>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setBusy(true);
          try {
            await onFile(f);
          } finally {
            setBusy(false);
          }
        }}
      />
    </button>
  );
}
