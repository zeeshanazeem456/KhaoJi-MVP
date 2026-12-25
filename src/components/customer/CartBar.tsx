"use client";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/components/Cart";
import { pkr } from "@/lib/format";

/** Phone shortcut to the cart. `raised` puts it above the bottom bar. The empty block keeps it from hiding the end of the page. */
export function CartBar({ raised = false }: { raised?: boolean }) {
  const { cart, count, subtotal } = useCart();
  if (!cart || !count) return null;
  return (
    <>
      <div aria-hidden className="h-[72px] lg:hidden" />
      <div className={`fixed inset-x-0 z-20 px-4 lg:hidden ${raised ? "bottom-[calc(84px+env(safe-area-inset-bottom))] md:bottom-5" : "bottom-[max(16px,env(safe-area-inset-bottom))]"}`}>
        <Link href="/customer/cart" className="mx-auto flex min-h-[54px] max-w-xl animate-rise items-center gap-3 rounded-2xl bg-red px-4 text-white shadow-lift">
          <span className="flex h-8 min-w-[32px] items-center justify-center rounded-lg bg-white/20 px-2 text-sm font-bold tabular-nums">{count}</span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block font-semibold">View cart</span>
            <span className="block truncate text-xs text-white/85">{cart.restaurant_name}</span>
          </span>
          <span className="flex items-center gap-1.5 font-bold tabular-nums"><ShoppingBag size={18} aria-hidden />{pkr(subtotal)}</span>
        </Link>
      </div>
    </>
  );
}
