"use client";
import Link from "next/link";
import { Check, Home, MapPin, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useAddresses } from "@/components/Addresses";
import { Sheet } from "@/components/Sheet";
import { useViewer } from "./Viewer";

/** Pick a saved address, or type one before logging in. */
export function AddressSheet({ open, onClose, returnTo }: { open: boolean; onClose: () => void; returnTo: string }) {
  const viewer = useViewer();
  const { addresses, selected, select, draft, setDraft } = useAddresses();
  const [text, setText] = useState(draft);
  useEffect(() => setText(draft), [draft, open]);

  return (
    <Sheet open={open} onClose={onClose} title="Deliver to">
      {viewer ? (
        <>
          {addresses.length === 0 && <p className="text-sm text-ink-muted">You have no saved addresses yet.</p>}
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
          <Link href={`/customer/address/new?return=${encodeURIComponent(returnTo)}`} onClick={onClose} className="btn-outline mt-4 w-full">
            <Plus size={18} aria-hidden /> Add a new address
          </Link>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setDraft(text.trim());
            onClose();
          }}
        >
          <label htmlFor="sheet-address" className="label">Your delivery address</label>
          <input id="sheet-address" className="input" autoComplete="street-address" placeholder="House 12, Street 4, G-11/2, Islamabad" value={text} onChange={(e) => setText(e.target.value)} />
          <button type="submit" className="btn-primary mt-3 w-full">Save address</button>
          <p className="mt-4 text-center text-sm text-ink-muted">
            Have an account?{" "}
            <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className="font-semibold text-red hover:underline">Log in</Link> to use your saved addresses.
          </p>
        </form>
      )}
    </Sheet>
  );
}
