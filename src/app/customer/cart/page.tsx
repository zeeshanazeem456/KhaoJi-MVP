"use client";
import { useCart } from "@/components/Cart";
import { PageHeader } from "@/components/AppShell";
import { CartPanel } from "@/components/customer/CartPanel";

export default function CartPage() {
  const { cart, clear } = useCart();
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader
        title="Your cart"
        back={cart ? `/customer/r/${cart.restaurant_id}` : "/customer"}
        right={cart && <button onClick={clear} className="text-sm font-semibold text-red underline-offset-4 hover:underline">Clear</button>}
      />
      {cart && <p className="-mt-2 mb-2 text-sm text-ink-muted">From {cart.restaurant_name}</p>}
      <CartPanel />
    </div>
  );
}
