"use client";
import Link from "next/link";
import { ArrowRight, Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { pkr } from "@/lib/format";
import { useCart } from "@/components/Cart";
import { FoodImage } from "@/components/FoodImage";
import { useSettings } from "@/hooks/useSettings";

/** Cart lines + totals. Used on the cart page and the desktop restaurant sidebar. */
export function CartPanel({ compact = false }: { compact?: boolean }) {
  const { cart, setQty, subtotal } = useCart();
  const { settings } = useSettings();
  const fee = settings?.delivery_fee ?? 0;

  if (!cart || cart.lines.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-ink-muted">
        <ShoppingBag className="mx-auto mb-2 text-red" aria-hidden />
        Your cart is empty. Add something tasty.
      </div>
    );
  }

  return (
    <div>
      <ul className="divide-y divide-line">
        {cart.lines.map((l) => (
          <li key={l.menu_item_id} className="flex items-center gap-3 py-3">
            <FoodImage src={l.image_url} alt={l.name} className={compact ? "h-12 w-12" : "h-16 w-16"} iconSize={20} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{l.name}</p>
              <p className="text-sm font-semibold text-red tabular-nums">{pkr(l.price)}</p>
              <div className="mt-1.5 flex items-center gap-2">
                <button aria-label={`Remove one ${l.name}`} onClick={() => setQty(l.menu_item_id, l.qty - 1)} className="flex h-7 w-7 items-center justify-center rounded-full border border-line hover:border-red hover:text-red">
                  <Minus size={14} aria-hidden />
                </button>
                <span className="w-5 text-center text-sm font-semibold tabular-nums">{l.qty}</span>
                <button aria-label={`Add one more ${l.name}`} onClick={() => setQty(l.menu_item_id, l.qty + 1)} className="flex h-7 w-7 items-center justify-center rounded-full border border-line hover:border-red hover:text-red">
                  <Plus size={14} aria-hidden />
                </button>
              </div>
            </div>
            <button aria-label={`Remove ${l.name}`} onClick={() => setQty(l.menu_item_id, 0)} className="flex h-9 w-9 items-center justify-center rounded-full text-red hover:bg-red-soft">
              <Trash2 size={17} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <Link href={`/customer/r/${cart.restaurant_id}`} className="mt-1 flex items-center justify-between rounded-xl border border-dashed border-line px-3 py-3 text-sm text-ink-muted hover:border-red hover:text-red">
        Add more items <Plus size={16} className="text-red" aria-hidden />
      </Link>
      <dl className="mt-4 space-y-1.5 text-sm">
        <div className="flex justify-between"><dt className="text-ink-muted">Subtotal</dt><dd className="font-semibold tabular-nums">{pkr(subtotal)}</dd></div>
        <div className="flex justify-between"><dt className="text-ink-muted">Delivery fee</dt><dd className="font-semibold tabular-nums">{pkr(fee)}</dd></div>
        <div className="flex justify-between border-t border-line pt-3 text-lg font-bold"><dt>Total</dt><dd className="text-red tabular-nums">{pkr(subtotal + fee)}</dd></div>
      </dl>
      <Link href="/customer/checkout" className="btn-primary mt-4 w-full min-h-[50px]">
        Proceed to checkout <ArrowRight size={18} aria-hidden />
      </Link>
    </div>
  );
}
