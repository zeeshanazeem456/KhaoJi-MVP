"use client";
import { useEffect, useState } from "react";
import { useCart } from "@/components/Cart";
import { Sheet } from "@/components/Sheet";
import { useToast } from "@/components/Toast";
import { offerRules, useOffers } from "@/hooks/useOffers";

export function PromoSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { promo, applyPromo } = useCart();
  const { offers } = useOffers();
  const toast = useToast();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setCode(promo?.code ?? "");
      setError(null);
    }
    // Only when it opens: typing must not be reset
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function apply(value: string) {
    setBusy(true);
    setCode(value);
    const problem = await applyPromo(value);
    setBusy(false);
    setError(problem);
    if (problem) return;
    toast(`${value.trim().toUpperCase()} applied`);
    onClose();
  }

  return (
    <Sheet open={open} onClose={onClose} title="Apply promo code">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          apply(code);
        }}
      >
        <input aria-label="Promo code" aria-invalid={!!error} className="input uppercase placeholder:normal-case" autoCapitalize="characters" autoComplete="off" placeholder="Type your code" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn-primary min-h-[48px]" disabled={busy}>{busy ? "Checking…" : "Apply"}</button>
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-red">{error}</p>}

      {!!offers?.length && (
        <>
          <h3 className="mb-2 mt-6 font-semibold">Offers right now</h3>
          <ul className="space-y-2">
            {offers.map((o) => (
              <li key={o.code} className="flex items-center gap-3 rounded-xl border border-line p-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{o.title}</p>
                  <p className="text-xs text-ink-muted">{offerRules(o)}</p>
                </div>
                <button className="btn-outline btn-sm" disabled={busy} onClick={() => apply(o.code)} aria-label={`Use ${o.code}`}>{o.code}</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Sheet>
  );
}
