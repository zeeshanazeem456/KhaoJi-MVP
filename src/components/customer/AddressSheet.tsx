"use client";
import Link from "next/link";
import { Check, Home, MapPin, Plus, X } from "lucide-react";
import { useEffect } from "react";
import { useAddresses } from "@/components/Addresses";

/** Bottom sheet to pick which saved address to deliver to. */
export function AddressSheet({ open, onClose, returnTo }: { open: boolean; onClose: () => void; returnTo: string }) {
  const { addresses, selected, select } = useAddresses();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Choose delivery address"
        className="w-full max-w-md rounded-t-3xl bg-white p-5 pb-8 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="h2">Deliver to</h2>
          <button onClick={onClose} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-mist">
            <X size={20} aria-hidden />
          </button>
        </div>
        <ul className="space-y-2">
          {addresses.map((a) => {
            const on = selected?.id === a.id;
            return (
              <li key={a.id}>
                <button
                  onClick={() => {
                    select(a.id);
                    onClose();
                  }}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${on ? "border-red bg-red-soft" : "border-line hover:bg-mist"}`}
                >
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-red shadow-card">
                    {a.label.toLowerCase() === "home" ? <Home size={17} aria-hidden /> : <MapPin size={17} aria-hidden />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{a.label}</span>
                    <span className="block text-sm text-ink-muted">{a.address}</span>
                  </span>
                  {on && <Check size={20} className="mt-2 text-red" aria-label="Selected" />}
                </button>
              </li>
            );
          })}
        </ul>
        <Link href={`/customer/address/new?return=${encodeURIComponent(returnTo)}`} className="btn-outline mt-4 w-full">
          <Plus size={18} aria-hidden /> Add a new address
        </Link>
      </div>
    </div>
  );
}
