"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Banknote, Check, MapPin, Plus, ShoppingBag, Smartphone } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { PaymentMethod } from "@/lib/types";
import { errMsg, PAYMENT_LABEL, pkr } from "@/lib/format";
import { useCart, useFreshCart } from "@/components/Cart";
import { useAddresses } from "@/components/Addresses";
import { useToast } from "@/components/Toast";
import { Empty } from "@/components/Empty";
import { Totals } from "@/components/customer/CartPanel";
import { Page } from "@/components/customer/Page";
import { useSettings } from "@/hooks/useSettings";

const METHODS: { id: PaymentMethod; hint: string; icon: typeof Banknote }[] = [
  { id: "cod", hint: "Pay the rider in cash", icon: Banknote },
  { id: "jazzcash", hint: "Pay now from your JazzCash wallet", icon: Smartphone },
  { id: "easypaisa", hint: "Pay now from your Easypaisa wallet", icon: Smartphone },
];

const NEW_ADDRESS = "/customer/address/new?return=/customer/checkout";

export default function CheckoutPage() {
  const router = useRouter();
  const toast = useToast();
  const { cart, ready, clear, totals, settled, promo, count, problem, offline, refresh } = useCart();
  useFreshCart();
  const { addresses, selected, select, loaded } = useAddresses();
  const { settings } = useSettings();
  const [method, setMethod] = useState<PaymentMethod>("cod");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  if (!cart)
    return (
      <Page title="Checkout" back="/customer/restaurants" narrow>
        {ready && !busy && (
          <Empty icon={ShoppingBag} title="Your cart is empty" hint="Pick a restaurant and add something." action={<Link href="/customer/restaurants" className="btn-primary">Browse restaurants</Link>} />
        )}
      </Page>
    );

  async function placeOrder() {
    if (!cart || !totals) return;
    if (!selected) return toast("Add a delivery address first", "error");
    setBusy(true);
    const { data, error } = await supabaseBrowser().rpc("place_order", {
      p_restaurant_id: cart.restaurant_id,
      p_address: { address: selected.address, details: selected.details, lat: selected.lat, lng: selected.lng },
      p_items: cart.lines.map((l) => ({ menu_item_id: l.menu_item_id, qty: l.qty })),
      p_payment_method: method,
      p_note: note,
      p_promo_code: totals.discount > 0 ? promo?.code : null,
      p_total_seen: totals.total,
    });
    if (error) {
      setBusy(false);
      refresh(); // show what changed: a price, the promo code, a dish that sold out
      return toast(errMsg(error), "error");
    }
    const orderId = data as string;
    if (method !== "cod") return router.replace(`/customer/pay/${orderId}`); // the cart is kept until the payment goes through
    clear();
    router.replace(`/customer/orders/${orderId}`);
  }

  const pick = (on: boolean) => `flex w-full gap-3 rounded-2xl border p-4 text-left transition ${on ? "border-red bg-red-soft" : "border-line hover:bg-mist"}`;
  return (
    <Page title="Checkout" back="/customer/cart" narrow>
      <div className="space-y-7">
        <section>
          <h2 className="h2 mb-3">Delivery address</h2>
          {loaded && addresses.length === 0 ? (
            <Link href={NEW_ADDRESS} className="flex items-center gap-3 rounded-2xl border border-dashed border-red p-4 text-red">
              <Plus size={20} aria-hidden /> <span className="font-semibold">Add your delivery address</span>
            </Link>
          ) : (
            <div role="radiogroup" aria-label="Delivery address" className="space-y-2.5">
              {addresses.map((a) => {
                const on = selected?.id === a.id;
                return (
                  <button key={a.id} role="radio" aria-checked={on} onClick={() => select(a.id)} className={`${pick(on)} items-start`}>
                    <MapPin size={22} className="mt-0.5 shrink-0 text-red" fill="currentColor" stroke="white" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{a.label}</span>
                      <span className="block text-sm text-ink-muted">{a.address}</span>
                      {a.details && <span className="block text-xs text-ink-faint">{a.details}</span>}
                    </span>
                    {on && <Check size={20} className="text-red" aria-hidden />}
                  </button>
                );
              })}
              <Link href={NEW_ADDRESS} className="flex w-fit items-center gap-2 px-1 py-1 text-sm font-semibold text-red">
                <Plus size={16} aria-hidden /> Add another address
              </Link>
            </div>
          )}
          <label htmlFor="note" className="label mt-5">Note for the restaurant <span className="font-normal text-ink-muted">(optional)</span></label>
          <textarea id="note" className="input py-3" rows={2} maxLength={300} placeholder="Less spicy, extra raita…" value={note} onChange={(e) => setNote(e.target.value)} />
        </section>

        <section>
          <h2 className="h2 mb-3">Payment method</h2>
          <div role="radiogroup" aria-label="Payment method" className="space-y-2.5">
            {METHODS.map((m) => {
              const on = method === m.id;
              return (
                <button key={m.id} role="radio" aria-checked={on} onClick={() => setMethod(m.id)} className={`${pick(on)} items-center`}>
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${on ? "bg-red text-white" : "bg-mist"}`}><m.icon size={20} aria-hidden /></span>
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

        <section className="rounded-3xl bg-[#F8F7F6] p-5">
          <h2 className="mb-4 font-semibold">{cart.restaurant_name}, {count} item{count > 1 ? "s" : ""}</h2>
          <Totals />
          {promo?.error && <p role="alert" className="mt-3 text-sm text-red">{promo.code}: {promo.error}</p>}
        </section>

        <div className="space-y-3">
          {(problem || offline) && (
            <p role="alert" className="rounded-xl bg-warn-light px-4 py-3 text-sm font-medium text-warn">
              {problem ?? <>We couldn&apos;t work out your total. Check your internet, then <button onClick={refresh} className="font-bold underline underline-offset-2">try again</button>.</>}
            </p>
          )}
          <button className="btn-primary min-h-[58px] w-full text-base" disabled={busy || !selected || !!problem || !totals || !settled} onClick={placeOrder}>
            {busy ? "Placing order…" : !selected ? "Add an address to order" : !totals || !settled ? "Checking your total…" : method === "cod" ? `Place order · ${pkr(totals.total)}` : `Pay ${pkr(totals.total)} with ${PAYMENT_LABEL[method]}`}
          </button>
        </div>
      </div>
    </Page>
  );
}
