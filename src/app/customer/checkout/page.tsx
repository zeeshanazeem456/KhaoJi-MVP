"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Banknote, Check, MapPin, Plus, ShoppingBag, Smartphone } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { PaymentMethod } from "@/lib/types";
import { errMsg, PAYMENT_LABEL, pkr } from "@/lib/format";
import { useCart } from "@/components/Cart";
import { useAddresses } from "@/components/Addresses";
import { useToast } from "@/components/Toast";
import { Empty } from "@/components/Empty";
import { PageHeader } from "@/components/AppShell";
import { useSettings } from "@/hooks/useSettings";

const METHODS: { id: PaymentMethod; hint: string; icon: typeof Banknote }[] = [
  { id: "cod", hint: "Pay the rider in cash", icon: Banknote },
  { id: "jazzcash", hint: "Pay now from your JazzCash wallet", icon: Smartphone },
  { id: "easypaisa", hint: "Pay now from your Easypaisa wallet", icon: Smartphone },
];

export default function CheckoutPage() {
  const router = useRouter();
  const toast = useToast();
  const { cart, clear, subtotal, count } = useCart();
  const { addresses, selected, select, loaded } = useAddresses();
  const { settings } = useSettings();
  const [method, setMethod] = useState<PaymentMethod>("cod");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  if (!cart)
    return (
      <Empty icon={ShoppingBag} title="Your cart is empty" hint="Pick a restaurant and add something." action={<Link href="/customer/restaurants" className="btn-primary">Browse restaurants</Link>} />
    );

  const fee = settings?.delivery_fee ?? 0;

  async function placeOrder() {
    if (!cart) return;
    if (!selected) return toast("Add a delivery address first", "error");
    setBusy(true);
    const { data, error } = await supabaseBrowser().rpc("place_order", {
      p_restaurant_id: cart.restaurant_id,
      p_address: { address: selected.address, details: selected.details, lat: selected.lat, lng: selected.lng },
      p_items: cart.lines.map((l) => ({ menu_item_id: l.menu_item_id, qty: l.qty })),
      p_payment_method: method,
      p_note: note,
    });
    setBusy(false);
    if (error) return toast(errMsg(error), "error");
    clear();
    const orderId = data as string;
    router.replace(method === "cod" ? `/customer/orders/${orderId}` : `/customer/pay/${orderId}`);
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader title="Checkout" back="/customer/cart" />

      <section>
        <h2 className="mb-2 font-semibold">Delivery address</h2>
        {loaded && addresses.length === 0 ? (
          <Link href="/customer/address/new?return=/customer/checkout" className="flex items-center gap-3 rounded-2xl border border-dashed border-red p-4 text-red">
            <Plus size={20} aria-hidden /> <span className="font-semibold">Add your delivery address</span>
          </Link>
        ) : (
          <div role="radiogroup" aria-label="Delivery address" className="space-y-2">
            {addresses.map((a) => {
              const on = selected?.id === a.id;
              return (
                <button
                  key={a.id}
                  role="radio"
                  aria-checked={on}
                  onClick={() => select(a.id)}
                  className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition ${on ? "border-red bg-red-soft" : "border-line hover:bg-mist"}`}
                >
                  <MapPin size={20} className="mt-0.5 shrink-0 text-red" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{a.label}</span>
                    <span className="block text-sm text-ink-muted">{a.address}</span>
                    {a.details && <span className="block text-xs text-ink-faint">{a.details}</span>}
                  </span>
                  {on && <Check size={20} className="text-red" aria-label="Selected" />}
                </button>
              );
            })}
            <Link href="/customer/address/new?return=/customer/checkout" className="flex items-center gap-2 px-1 py-1 text-sm font-semibold text-red">
              <Plus size={16} aria-hidden /> Add another address
            </Link>
          </div>
        )}
        <label htmlFor="note" className="label mt-4">Note for the restaurant <span className="font-normal text-ink-muted">(optional)</span></label>
        <textarea id="note" className="input py-3" rows={2} placeholder="Less spicy, extra raita…" value={note} onChange={(e) => setNote(e.target.value)} />
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Payment method</h2>
        <div role="radiogroup" aria-label="Payment method" className="space-y-2">
          {METHODS.map((m) => {
            const on = method === m.id;
            return (
              <button key={m.id} role="radio" aria-checked={on} onClick={() => setMethod(m.id)} className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition ${on ? "border-red bg-red-soft" : "border-line hover:bg-mist"}`}>
                <span className={`flex h-10 w-10 items-center justify-center rounded-full ${on ? "bg-red text-white" : "bg-mist text-ink"}`}><m.icon size={19} aria-hidden /></span>
                <span className="flex-1">
                  <span className="block font-semibold">{PAYMENT_LABEL[m.id]}</span>
                  <span className="block text-sm text-ink-muted">{m.hint}</span>
                </span>
                {m.id !== "cod" && settings?.payments_mode === "sandbox" && <span className="chip bg-info-light text-info">Test mode</span>}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl bg-mist p-4">
        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-ink-muted">{cart.restaurant_name}, {count} item{count > 1 ? "s" : ""}</dt><dd className="font-semibold tabular-nums">{pkr(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-ink-muted">Delivery fee</dt><dd className="font-semibold tabular-nums">{pkr(fee)}</dd></div>
          <div className="flex justify-between border-t border-line pt-2.5 text-lg font-bold"><dt>Total</dt><dd className="text-red tabular-nums">{pkr(subtotal + fee)}</dd></div>
        </dl>
      </section>

      <button className="btn-primary w-full min-h-[52px] text-base" disabled={busy || !selected} onClick={placeOrder}>
        {busy ? "Placing order…" : method === "cod" ? `Place order · ${pkr(subtotal + fee)}` : `Pay ${pkr(subtotal + fee)} with ${PAYMENT_LABEL[method]}`}
      </button>
    </div>
  );
}
