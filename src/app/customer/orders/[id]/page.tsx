"use client";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { useCallback } from "react";
import { Check, ChevronRight, MapPin, Phone } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { OrderFull } from "@/lib/types";
import { deliveryPlace, ORDER_SELECT, PAYMENT_LABEL, PAYMENT_STATUS_LABEL, timeOf } from "@/lib/format";
import { useLiveOrders } from "@/hooks/useLiveOrders";
import { useOrderAction } from "@/hooks/useOrderAction";
import { OrderItemsList } from "@/components/OrderItemsList";
import { PageHeader } from "@/components/AppShell";
import { RateOrder } from "@/components/customer/RateOrder";
import type { MapPoint } from "@/components/Map";

const RouteMap = dynamic(() => import("@/components/Map").then((m) => m.RouteMap), {
  ssr: false,
  loading: () => <div className="h-56 animate-pulse rounded-2xl bg-mist" />,
});

type Step = { label: string; time: string; state: "done" | "now" | "todo" };

function steps(o: OrderFull): Step[] {
  const order = ["placed", "accepted", "preparing", "ready", "picked_up", "delivered"];
  const at = order.indexOf(o.status);
  const eta = new Date(new Date(o.created_at).getTime() + (o.restaurant?.est_delivery_mins ?? 30) * 60000).toISOString();
  const s = (from: number, upto: number) => (at > upto ? "done" : at >= from ? "now" : "todo") as Step["state"];
  return [
    { label: at === 0 ? "Waiting for the restaurant" : "Order confirmed", time: timeOf(o.accepted_at ?? o.created_at), state: at === 0 ? "now" : "done" },
    { label: o.status === "ready" ? "Packed, rider on the way to pick up" : "Preparing your food", time: timeOf(o.ready_at), state: s(1, 3) },
    { label: "Out for delivery", time: timeOf(o.picked_up_at), state: s(4, 4) },
    { label: o.status === "delivered" ? "Delivered" : "Almost there", time: o.delivered_at ? timeOf(o.delivered_at) : `Est. ${timeOf(eta)}`, state: o.status === "delivered" ? "done" : "todo" },
  ];
}

export default function TrackOrderPage() {
  const { id } = useParams<{ id: string }>();
  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().from("orders").select(ORDER_SELECT).eq("id", id);
    return (data as OrderFull[]) ?? [];
  }, [id]);
  const { orders, loading, refresh } = useLiveOrders(`track-${id}`, load, { filter: `id=eq.${id}`, pollMs: 15000 });
  const { run, busy } = useOrderAction(refresh);
  const o = orders[0];

  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-mist" aria-label="Loading order" />;
  if (!o) return <p className="text-ink-muted">We couldn&apos;t find this order.</p>;

  const closed = o.status === "rejected" || o.status === "cancelled";
  const points: MapPoint[] = [];
  if (o.restaurant?.lat != null && o.restaurant?.lng != null) points.push({ lat: o.restaurant.lat, lng: o.restaurant.lng, kind: "restaurant", label: o.restaurant.name });
  if (o.delivery_lat != null && o.delivery_lng != null) points.push({ lat: o.delivery_lat, lng: o.delivery_lng, kind: "home", label: "Delivery address" });

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <PageHeader title="Order tracking" back="/customer/orders" />

      <p className="-mt-2 text-sm text-ink-muted">
        Order #{o.order_no} from <b className="text-ink">{o.restaurant?.name}</b>
      </p>

      {closed ? (
        <div className="rounded-2xl bg-red-light p-4 text-red">
          <p className="font-semibold">{o.status === "rejected" ? "The restaurant couldn't take this order" : "This order was cancelled"}</p>
          {o.reject_reason && <p className="text-sm">Reason: {o.reject_reason}</p>}
          {o.payment_status === "refund_pending" && <p className="text-sm">Your payment will be refunded.</p>}
        </div>
      ) : (
        <ol className="space-y-0" aria-label="Order progress">
          {steps(o).map((s, i, all) => (
            <li key={s.label} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full ${
                    s.state === "done" ? "bg-red text-white" : s.state === "now" ? "border-[3px] border-red bg-white" : "border-2 border-line bg-white"
                  }`}
                >
                  {s.state === "done" && <Check size={15} strokeWidth={3} aria-hidden />}
                  {s.state === "now" && <span className="h-2.5 w-2.5 rounded-full bg-red" />}
                </span>
                {i < all.length - 1 && <span className={`w-0.5 flex-1 ${s.state === "done" ? "bg-red" : "bg-line"}`} style={{ minHeight: 26 }} />}
              </div>
              <div className="pb-4">
                <p className={`text-sm ${s.state === "todo" ? "text-ink-muted" : "font-semibold"}`}>{s.label}</p>
                {s.time && <p className="text-xs text-ink-muted">{s.time}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}

      {points.length > 0 && <RouteMap points={points} className="h-56" />}

      <section className="space-y-4 rounded-2xl p-4 shadow-card">
        {o.rider && !closed && (
          <div>
            <p className="mb-2 font-semibold">{o.status === "delivered" ? "Delivered by" : o.status === "picked_up" ? "Rider is on the way" : "Your rider"}</p>
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-light text-lg font-bold text-red">{o.rider.full_name.charAt(0)}</span>
              <span className="flex-1 font-semibold">{o.rider.full_name}</span>
              <a href={`tel:${o.rider.phone}`} aria-label={`Call ${o.rider.full_name}`} className="flex h-11 w-11 items-center justify-center rounded-full border border-red text-red hover:bg-red-soft">
                <Phone size={18} aria-hidden />
              </a>
            </div>
          </div>
        )}
        <div className="flex items-start gap-3 border-t border-line pt-4 first:border-0 first:pt-0">
          <MapPin size={20} className="mt-0.5 shrink-0 text-red" aria-hidden />
          <div className="flex-1">
            <p className="text-xs text-ink-muted">Delivering to</p>
            <p className="font-semibold">{deliveryPlace(o)}</p>
            {o.delivery_details && <p className="text-sm text-ink-muted">{o.delivery_details}</p>}
          </div>
          <ChevronRight size={18} className="mt-3 text-ink-faint" aria-hidden />
        </div>
        <p className="border-t border-line pt-3 text-sm text-ink-muted">
          {PAYMENT_LABEL[o.payment_method]}, {PAYMENT_STATUS_LABEL[o.payment_status].toLowerCase()}
        </p>
      </section>

      {o.status === "delivered" && <RateOrder order={o} onDone={refresh} />}

      <section className="rounded-2xl p-4 shadow-card">
        <h2 className="mb-3 font-semibold">Order summary</h2>
        <OrderItemsList order={o} />
      </section>

      {o.status === "placed" && (
        <button className="btn-danger w-full" disabled={!!busy} onClick={() => run(o.id, "cancel", {}, "Order cancelled")}>
          Cancel order
        </button>
      )}
    </div>
  );
}
