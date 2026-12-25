"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Percent, Tag } from "lucide-react";
import { useCart } from "@/components/Cart";
import { Empty } from "@/components/Empty";
import { useToast } from "@/components/Toast";
import { LoadFailed } from "@/components/customer/LoadFailed";
import { Page } from "@/components/customer/Page";
import { offerRules, useOffers } from "@/hooks/useOffers";

export default function OffersPage() {
  const router = useRouter();
  const toast = useToast();
  const { cart, applyPromo } = useCart();
  const { offers, failed, reload } = useOffers();

  /** With food in the cart the code is applied. Otherwise it is copied for later. */
  async function use(code: string) {
    if (cart) {
      const problem = await applyPromo(code);
      if (problem) return toast(problem, "error");
      toast(`${code} applied to your cart`);
      return router.push("/customer/cart");
    }
    try {
      await navigator.clipboard.writeText(code);
      toast(`${code} copied. Use it in your cart.`);
    } catch {
      toast(`Type ${code} in your cart to use it.`, "info");
    }
  }

  return (
    <Page title="Offers" back="/">
      {failed && !offers ? (
        <LoadFailed onRetry={reload} />
      ) : offers === null ? (
        <div className="h-36 animate-pulse rounded-3xl bg-mist" role="status" aria-label="Loading offers" />
      ) : offers.length === 0 ? (
        <Empty icon={Tag} title="No offers right now" hint="New promo codes show up here." action={<Link href="/customer/restaurants" className="btn-primary">Browse restaurants</Link>} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {offers.map((o) => (
            <li key={o.code} className="relative overflow-hidden rounded-3xl bg-red p-6 text-white">
              <Percent size={150} strokeWidth={1.4} aria-hidden className="absolute -bottom-8 -right-6 text-white/10" />
              <h2 className="text-2xl font-bold leading-tight">{o.title}</h2>
              <p className="mt-1.5 text-sm text-white/85">{offerRules(o)}</p>
              <div className="relative mt-5 flex items-center justify-between gap-3">
                <span className="rounded-lg border border-dashed border-white/70 px-3 py-1.5 font-bold tracking-wide">{o.code}</span>
                <button onClick={() => use(o.code)} className="btn btn-sm bg-white text-red hover:bg-red-light">{cart ? "Use it" : "Copy code"}</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
