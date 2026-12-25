"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChevronRight, Minus, Percent, Plus, ShoppingBag, Trash2, UtensilsCrossed, X } from "lucide-react";
import { pkr } from "@/lib/format";
import { useCart, type CartLine } from "@/components/Cart";
import { FoodImage } from "@/components/FoodImage";
import { PromoSheet } from "./PromoSheet";

/** The basket: lines, promo code, totals and checkout. `side` is the desktop card beside a menu. */
export function CartPanel({ side = false }: { side?: boolean }) {
  const { cart, ready, missing } = useCart();

  if (!ready) return <div className="h-40 animate-pulse rounded-2xl bg-mist" role="status" aria-label="Loading your cart" />;
  if (!cart || cart.lines.length === 0) {
    return (
      <div className="py-10 text-center text-ink-muted">
        <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-red-soft text-red"><ShoppingBag size={24} aria-hidden /></span>
        <p className="font-semibold text-ink">Your cart is empty</p>
        <p className="mt-1 text-sm">{side ? "Tap + on a dish to add it." : "Add something tasty."}</p>
        {!side && <Link href="/customer/restaurants" className="btn-primary mt-5">Browse restaurants</Link>}
      </div>
    );
  }

  return (
    <div>
      <ul className={side ? "divide-y divide-line" : "space-y-6"}>
        {cart.lines.map((l) => <Line key={l.menu_item_id} l={l} side={side} />)}
      </ul>

      <div className={`space-y-3 ${side ? "mt-3" : "mt-7"}`}>
        <Link href={`/customer/r/${cart.restaurant_id}`} className="flex min-h-[54px] items-center gap-3 rounded-xl bg-[#F8F7F6] px-4 text-[15px] text-ink-muted transition hover:bg-red-soft hover:text-red">
          <UtensilsCrossed size={19} className="text-red" aria-hidden />
          <span className="flex-1">Add more items</span>
          <Plus size={20} className="text-red" aria-hidden />
        </Link>
        <PromoRow />
      </div>

      <div className="mt-5 border-t border-line pt-5">
        <Totals />
      </div>

      {missing > 0 ? (
        <p role="status" className="mt-5 rounded-xl bg-warn-light px-4 py-3 text-sm font-medium text-warn">
          Add {pkr(missing)} more to order. The minimum at {cart.restaurant_name} is {pkr(cart.min_order ?? 0)}.
        </p>
      ) : (
        <Link href="/customer/checkout" className={`btn-primary w-full text-base ${side ? "mt-5 min-h-[54px]" : "mt-7 min-h-[58px]"}`}>
          Proceed to Checkout <ArrowRight size={20} aria-hidden />
        </Link>
      )}
    </div>
  );
}

function Line({ l, side }: { l: CartLine; side: boolean }) {
  const { setQty } = useCart();
  const round = `flex items-center justify-center rounded-full bg-mist transition hover:bg-red-light hover:text-red ${side ? "h-7 w-7" : "h-9 w-9"}`;
  const controls = (
    <>
      <button aria-label={`One less ${l.name}`} onClick={() => setQty(l.menu_item_id, l.qty - 1)} className={round}><Minus size={side ? 14 : 17} aria-hidden /></button>
      <span className={`text-center font-semibold tabular-nums ${side ? "w-6 text-sm" : "w-9 text-[17px]"}`}>{l.qty}</span>
      <button aria-label={`One more ${l.name}`} onClick={() => setQty(l.menu_item_id, l.qty + 1)} className={round}><Plus size={side ? 14 : 17} aria-hidden /></button>
      <button aria-label={`Remove ${l.name}`} onClick={() => setQty(l.menu_item_id, 0)} className={`${side ? "ml-2 h-7 w-7" : "ml-auto h-10 w-10 bg-red-soft"} flex items-center justify-center rounded-xl text-red transition hover:bg-red-light`}>
        <Trash2 size={side ? 16 : 19} aria-hidden />
      </button>
    </>
  );

  if (side) {
    return (
      <li className="flex gap-3 py-3.5">
        <FoodImage src={l.image_url} alt="" className="h-[60px] w-[60px] shrink-0" iconSize={20} />
        <div className="min-w-0 flex-1">
          <p className="flex justify-between gap-2 text-sm font-semibold"><span className="line-clamp-2">{l.name}</span><span className="shrink-0 tabular-nums">{pkr(l.price * l.qty)}</span></p>
          <div className="mt-1.5 flex items-center">
            <span className="mr-auto text-xs text-ink-muted tabular-nums">{l.qty > 1 && `${pkr(l.price)} each`}</span>
            {controls}
          </div>
        </div>
      </li>
    );
  }
  return (
    <li className="flex gap-5">
      <FoodImage src={l.image_url} alt="" className="h-[92px] w-[92px] shrink-0" rounded="rounded-2xl" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug">{l.name}</p>
        <p className="mt-0.5 text-[17px] font-bold tabular-nums">{pkr(l.price)}</p>
        <div className="mt-2 flex items-center pl-3">{controls}</div>
      </div>
    </li>
  );
}

function PromoRow() {
  const { promo, removePromo, totals } = useCart();
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="flex min-h-[54px] items-center rounded-xl bg-[#F8F7F6] text-[15px] transition hover:bg-red-soft">
        <button onClick={() => setOpen(true)} className="flex min-h-[54px] flex-1 items-center gap-3 px-4 text-left">
          <Percent size={19} strokeWidth={2.6} className="text-red" aria-hidden />
          {promo ? (
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{promo.code}</span>
              <span className={`block text-xs ${promo.error ? "text-red" : "text-ok"}`}>{promo.error ?? `You save ${pkr(totals.discount)}`}</span>
            </span>
          ) : (
            <span className="flex-1 text-ink-muted">Apply Promo Code</span>
          )}
          {!promo && <ChevronRight size={20} aria-hidden />}
        </button>
        {promo && (
          <button onClick={removePromo} aria-label={`Remove ${promo.code}`} className="icon-btn mr-1.5 text-ink-muted hover:text-red">
            <X size={18} aria-hidden />
          </button>
        )}
      </div>
      <PromoSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Subtotal, fees, discount and total for the current basket. */
export function Totals() {
  const { subtotal, totals, promo } = useCart();
  const row = (label: string, value: string, cls = "") => (
    <div className={`flex justify-between ${cls}`}><dt className="text-ink-muted">{label}</dt><dd className="font-semibold tabular-nums">{value}</dd></div>
  );
  return (
    <dl className="space-y-2.5 text-[15px]">
      {row("Subtotal", pkr(subtotal), "[&>dt]:text-ink")}
      {row("Delivery Fee", pkr(totals.delivery))}
      {totals.platform > 0 && row("Platform Fee", pkr(totals.platform))}
      {totals.discount > 0 && row(`Promo ${promo?.code ?? ""}`, `− ${pkr(totals.discount)}`, "[&>dd]:text-ok")}
      <div className="!mt-4 flex items-center justify-between border-t border-line pt-4 font-bold">
        <dt className="text-lg">Total</dt>
        <dd className="text-2xl text-red tabular-nums">{pkr(totals.total)}</dd>
      </div>
    </dl>
  );
}
