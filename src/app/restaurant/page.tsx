"use client";
import { useCallback, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { OrderFull } from "@/lib/types";
import { deliveryPlace, errMsg, ORDER_SELECT, PAYMENT_LABEL, PAYMENT_STATUS_LABEL, pkr, timeAgo } from "@/lib/format";
import { Bike, CookingPot, Inbox, MapPin, PackageCheck, Timer } from "lucide-react";
import { beep, useLiveOrders } from "@/hooks/useLiveOrders";
import { useOrderAction } from "@/hooks/useOrderAction";
import { useMyRestaurant } from "@/hooks/useMyRestaurant";
import { OfflineNote } from "@/components/OfflineNote";
import { OrderItemsList } from "@/components/OrderItemsList";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";

const PREP_TIMES = [10, 15, 20, 30];
const REJECT_REASONS = ["Item out of stock", "Too busy right now", "Closing soon"];

export default function RestaurantOrdersPage() {
  const toast = useToast();
  const { restaurant, setRestaurant } = useMyRestaurant();
  const rid = restaurant?.id;

  const load = useCallback(async () => {
    if (!rid) return [];
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    const { data, error } = await supabaseBrowser()
      .from("orders")
      .select(ORDER_SELECT)
      .eq("restaurant_id", rid)
      .or(`status.in.(placed,accepted,preparing,ready,picked_up),created_at.gte."${since.toISOString()}"`)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return data as unknown as OrderFull[];
  }, [rid]);

  const { orders, failed, refresh } = useLiveOrders(`rest-${rid}`, load, {
    filter: rid ? `restaurant_id=eq.${rid}` : undefined,
    enabled: !!rid,
    onNew: (o) => {
      if (o.status === "placed") {
        beep();
        toast(`New order #${o.order_no}!`, "info");
      }
    },
  });
  const { run, busy } = useOrderAction(refresh);

  async function toggleOpen() {
    if (!restaurant) return;
    const { error } = await supabaseBrowser()
      .from("restaurants")
      .update({ is_open: !restaurant.is_open })
      .eq("id", restaurant.id);
    if (error) return toast(errMsg(error), "error");
    setRestaurant({ ...restaurant, is_open: !restaurant.is_open });
  }

  const cols = [
    { title: "New orders", icon: Inbox, empty: "New orders appear here with a beep.", list: orders.filter((o) => o.status === "placed") },
    { title: "In the kitchen", icon: CookingPot, empty: "Accepted orders move here.", list: orders.filter((o) => o.status === "accepted" || o.status === "preparing") },
    { title: "Packed and out", icon: PackageCheck, empty: "Orders waiting for or with a rider.", list: orders.filter((o) => o.status === "ready" || o.status === "picked_up") },
  ];
  const doneToday = orders.filter((o) => o.status === "delivered");

  if (!restaurant) return <div className="h-40 animate-pulse rounded-3xl bg-mist" aria-label="Loading" />;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-bold leading-tight text-2xl sm:text-3xl">{restaurant.name}</h1>
          <p className="mt-1 text-ink-muted">
            {doneToday.length} delivered today. You pay KhaoJi <b className="text-ink">{restaurant.commission_rate}%</b> per order.
          </p>
        </div>
        <button
          onClick={toggleOpen}
          role="switch"
          aria-checked={restaurant.is_open}
          className={`flex min-h-[52px] items-center gap-3 rounded-full border border-red/40 px-2 pr-5 font-semibold shadow-card transition ${
            restaurant.is_open ? "bg-ok text-white" : "bg-white text-ink"
          }`}
        >
          <span className={`relative h-8 w-14 rounded-full ${restaurant.is_open ? "bg-white/30" : "bg-mist"}`}>
            <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${restaurant.is_open ? "left-7" : "left-1 bg-ink"}`} />
          </span>
          {restaurant.is_open ? "Taking orders" : "Closed. Tap to open"}
        </button>
      </div>

      {failed && <OfflineNote>No connection. New orders won't show here until the internet is back.</OfflineNote>}
      <div className="grid gap-5 lg:grid-cols-3">
        {cols.map((c) => (
          <section key={c.title} className="rounded-2xl bg-mist p-3">
            <h2 className="mb-3 flex items-center gap-2 px-1 font-bold">
              <c.icon size={18} aria-hidden /> {c.title}
              <span className="ml-auto flex h-7 min-w-[28px] items-center justify-center rounded-full bg-white px-2 text-sm tabular-nums">{c.list.length}</span>
            </h2>
            <div className="space-y-3">
              {c.list.length === 0 && <p className="px-1 py-6 text-center text-sm text-ink-muted">{c.empty}</p>}
              {c.list.map((o) => (
                <OrderCard key={o.id} o={o} busy={busy} run={run} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function OrderCard({
  o,
  busy,
  run,
}: {
  o: OrderFull;
  busy: string | null;
  run: (id: string, a: string, p?: Record<string, unknown>, ok?: string) => Promise<boolean>;
}) {
  const [rejecting, setRejecting] = useState(false);
  const isBusy = !!busy && busy.startsWith(o.id);

  return (
    <article className={`animate-ticket-in overflow-hidden rounded-2xl bg-white ${o.status === "placed" ? "border border-red/40 shadow-card" : "border border-line"}`}>
      <header className={`flex items-center justify-between gap-2 px-4 py-2.5 ${o.status === "placed" ? "bg-red-light" : "bg-white"}`}>
        <p className="font-bold text-2xl">#{o.order_no}</p>
        <StatusBadge status={o.status} />
      </header>
      <div className="border-t-2 border-dashed border-line px-4 py-3">
        <p className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
          <span>{timeAgo(o.created_at)}, for {o.customer?.full_name ?? "a student"}</span>
          <span className="flex items-center gap-1 font-semibold text-ink"><MapPin size={14} aria-hidden />{deliveryPlace(o)}</span>
        </p>
        <OrderItemsList order={o} showTotals={false} large />
        <p className="mt-3 flex justify-between text-sm">
          <span className="text-ink-muted">{PAYMENT_LABEL[o.payment_method]}, {PAYMENT_STATUS_LABEL[o.payment_status].toLowerCase()}</span>
          <span className="font-bold tabular-nums">{pkr(o.subtotal)}</span>
        </p>
        {o.rider && (
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-info-light px-3 py-2 text-sm text-info">
            <Bike size={16} aria-hidden /> <b>{o.rider.full_name}</b> {o.rider.phone}
          </p>
        )}
      </div>

      <footer className="px-4 pb-4">
        {o.status === "placed" && !rejecting && (
          <>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Timer size={15} aria-hidden /> Accept and say how long it takes</p>
            <div className="grid grid-cols-4 gap-2">
              {PREP_TIMES.map((m) => (
                <button key={m} className="btn btn-sm bg-red px-0 text-white hover:bg-red-dark" disabled={isBusy} onClick={() => run(o.id, "accept", { prep_mins: m }, `Accepted #${o.order_no}`)}>
                  {m} min
                </button>
              ))}
            </div>
            <button className="mt-2 w-full py-2 text-sm font-semibold text-red hover:underline" onClick={() => setRejecting(true)}>
              Can't make it
            </button>
          </>
        )}
        {o.status === "placed" && rejecting && (
          <>
            <p className="mb-2 text-sm font-semibold">Why can't you take it?</p>
            <div className="flex flex-wrap gap-2">
              {REJECT_REASONS.map((r) => (
                <button key={r} className="btn-danger btn-sm" disabled={isBusy} onClick={() => run(o.id, "reject", { reason: r }, `Rejected #${o.order_no}`)}>
                  {r}
                </button>
              ))}
              <button className="btn-secondary btn-sm" onClick={() => setRejecting(false)}>
                Back
              </button>
            </div>
          </>
        )}
        {o.status === "accepted" && (
          <button className="btn-primary w-full" disabled={isBusy} onClick={() => run(o.id, "preparing")}>
            Start cooking
          </button>
        )}
        {o.status === "preparing" && (
          <button className="btn-primary w-full" disabled={isBusy} onClick={() => run(o.id, "ready", {}, `#${o.order_no} is ready for pickup`)}>
            Packed, ready for pickup
          </button>
        )}
        {o.status === "accepted" && (
          <button className="mt-2 w-full py-2 text-sm font-semibold text-ink-muted hover:text-ink" disabled={isBusy} onClick={() => run(o.id, "ready", {}, `#${o.order_no} is ready for pickup`)}>
            Already packed? Mark ready
          </button>
        )}
        {o.status === "ready" && !o.rider && <p className="rounded-xl bg-warn-light px-3 py-2 text-sm font-semibold">Waiting for a rider to accept</p>}
        {o.status === "picked_up" && <p className="text-sm font-semibold text-ok">Rider has it. Nothing left to do.</p>}
      </footer>
    </article>
  );
}
