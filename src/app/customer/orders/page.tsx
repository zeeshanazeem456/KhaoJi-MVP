"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Receipt, RotateCcw, Star } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { OrderFull } from "@/lib/types";
import { ORDER_SELECT, paidTooLate, pkr, timeAgo } from "@/lib/format";
import { cuisineIcon } from "@/lib/categories";
import { coverOf } from "@/lib/photos";
import { useLiveOrders } from "@/hooks/useLiveOrders";
import { StatusBadge } from "@/components/StatusBadge";
import { Empty } from "@/components/Empty";
import { FoodImage } from "@/components/FoodImage";
import { OfflineNote } from "@/components/OfflineNote";
import { LoadFailed } from "@/components/customer/LoadFailed";
import { Page } from "@/components/customer/Page";
import { useCart } from "@/components/Cart";

const ACTIVE = ["placed", "accepted", "preparing", "ready", "picked_up", "pending_payment"];

export default function MyOrdersPage() {
  const router = useRouter();
  const { replace } = useCart();
  const { orders, loading, failed, refresh } = useLiveOrders("customer-list", async () => {
    const { data, error } = await supabaseBrowser().from("orders").select(ORDER_SELECT).order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    return data as unknown as OrderFull[];
  });

  function reorder(o: OrderFull) {
    replace({
      restaurant_id: o.restaurant_id,
      restaurant_name: o.restaurant?.name ?? "",
      lines: (o.order_items ?? []).filter((i) => i.menu_item_id).map((i) => ({ menu_item_id: i.menu_item_id!, name: i.name, price: i.price, qty: i.qty })),
    });
    router.push("/customer/cart");
  }

  const isActive = (o: OrderFull) => ACTIVE.includes(o.status) && !paidTooLate(o);
  const active = orders.filter(isActive);
  const past = orders.filter((o) => !isActive(o));

  const Row = ({ o }: { o: OrderFull }) => (
    <Link href={`/customer/orders/${o.id}`} className="flex items-center gap-3">
      <FoodImage src={o.restaurant && coverOf(o.restaurant, true)} alt="" icon={cuisineIcon(o.restaurant?.cuisine ?? "")} className="h-14 w-14 shrink-0" iconSize={20} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{o.restaurant?.name}</p>
        <p className="truncate text-xs text-ink-muted">{o.order_items?.map((i) => `${i.qty}× ${i.name}`).join(", ")}</p>
        <p className="mt-1 flex items-center gap-2 text-xs">{paidTooLate(o) ? <span className="chip bg-mist text-ink-muted">Not paid</span> : <StatusBadge status={o.status} />}<span className="text-ink-muted">{timeAgo(o.created_at)}</span></p>
      </div>
      <span className="text-right">
        <span className="block font-semibold tabular-nums">{pkr(o.total)}</span>
        <ChevronRight size={18} className="ml-auto text-ink-faint" aria-hidden />
      </span>
    </Link>
  );

  return (
    <Page title="My Orders" narrow>
      {loading ? (
        <div className="h-24 animate-pulse rounded-2xl bg-mist" aria-label="Loading orders" />
      ) : failed && orders.length === 0 ? (
        <LoadFailed onRetry={refresh} />
      ) : orders.length === 0 ? (
        <Empty icon={Receipt} title="No orders yet" hint="Your orders show up here, with live tracking." action={<Link href="/customer/restaurants" className="btn-primary">Browse restaurants</Link>} />
      ) : (
        <div className="space-y-7">
          {failed && <OfflineNote>No connection. This is the last update we got.</OfflineNote>}
          {active.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-semibold">In progress</h2>
              {active.map((o) => (
                <div key={o.id} className="rounded-2xl border border-red/30 bg-red-soft p-3"><Row o={o} /></div>
              ))}
            </section>
          )}
          {past.length > 0 && (
            <section>
              <h2 className="mb-1 font-semibold">Past orders</h2>
              <ul className="divide-y divide-line">
                {past.map((o) => (
                  <li key={o.id} className="py-4">
                    <Row o={o} />
                    <div className="mt-3 flex gap-2 pl-[68px]">
                      <button className="btn-secondary btn-sm" onClick={() => reorder(o)}><RotateCcw size={14} aria-hidden /> Reorder</button>
                      {o.status === "delivered" && !o.review && (
                        <Link href={`/customer/orders/${o.id}`} className="btn-outline btn-sm"><Star size={14} aria-hidden /> Rate</Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </Page>
  );
}
