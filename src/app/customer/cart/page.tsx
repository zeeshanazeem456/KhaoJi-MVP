"use client";
import { useCart } from "@/components/Cart";
import { CartPanel } from "@/components/customer/CartPanel";
import { Page } from "@/components/customer/Page";

export default function CartPage() {
  const { cart, clear } = useCart();
  return (
    <Page
      title="Your Cart"
      narrow
      back={cart ? `/customer/r/${cart.restaurant_id}` : "/customer/restaurants"}
      right={cart && <button onClick={clear} className="px-1 py-2 font-semibold text-red underline underline-offset-4">Clear</button>}
    >
      {cart && <p className="mb-5 text-sm text-ink-muted">From <b className="font-semibold text-ink">{cart.restaurant_name}</b></p>}
      <CartPanel />
    </Page>
  );
}
