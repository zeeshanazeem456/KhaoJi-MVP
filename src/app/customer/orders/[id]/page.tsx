"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useState } from "react";
import { Bike, Check, ChefHat, Hourglass, MapPin, MessageCircleMore, Phone, ShoppingBag, type LucideIcon } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { OrderFull } from "@/lib/types";
import { deliveryPlace, errMsg, FLOW, km, ORDER_SELECT, paidTooLate, PAYMENT_LABEL, PAYMENT_STATUS_LABEL, pkr, timeOf, whatsappUrl } from "@/lib/format";
import { useFees } from "@/hooks/useFees";
import { useLiveOrders } from "@/hooks/useLiveOrders";
import { useOrderAction } from "@/hooks/useOrderAction";
import { Empty } from "@/components/Empty";
import { OfflineNote } from "@/components/OfflineNote";
import { OrderItemsList } from "@/components/OrderItemsList";
import { RiderAvatar } from "@/components/RiderAvatar";
import { Sheet } from "@/components/Sheet";
import { Rating } from "@/components/Stars";
import { useToast } from "@/components/Toast";
import { LoadFailed } from "@/components/customer/LoadFailed";
import { Page } from "@/components/customer/Page";
import { RateOrder } from "@/components/customer/RateOrder";
import type { MapPoint } from "@/components/Map";

const RouteMap = dynamic(() => import("@/components/Map").then((m) => m.RouteMap), { ssr: false, loading: () => <div className="h-[300px] animate-pulse bg-mist md:h-full" /> });

type Step = { label: string; time: string; state: "done" | "now" | "todo"; icon?: LucideIcon };

const etaOf = (o: OrderFull) => new Date(new Date(o.created_at).getTime() + (o.restaurant?.est_delivery_mins ?? 30) * 60000);

function steps(o: OrderFull): Step[] {
  const at = FLOW.indexOf(o.status);
  const state = (from: number, upto: number): Step["state"] => (at > upto ? "done" : at >= from ? "now" : "todo");
  const delivered = o.status === "delivered";
  return [
    { label: at === 0 ? "Waiting for the restaurant" : "Order Confirmed", time: timeOf(o.accepted_at ?? o.created_at), state: at === 0 ? "now" : "done", icon: Hourglass },
    { label: o.status === "ready" ? "Packed, waiting for the rider" : "Preparing Your Food", time: timeOf(o.ready_at), state: state(1, 3), icon: o.status === "ready" ? ShoppingBag : ChefHat },
    { label: "Out for Delivery", time: timeOf(o.picked_up_at), state: state(4, 4), icon: Bike },
    { label: delivered ? "Delivered" : "Almost There", time: delivered ? timeOf(o.delivered_at) : `Est. ${timeOf(etaOf(o).toISOString())}`, state: delivered ? "done" : "todo" },
  ];
}

/** The rider's position, unless their phone has gone quiet and it could be long out of date. */
function riderAt(o: OrderFull) {
  const fresh = o.rider_seen_at && Date.now() - new Date(o.rider_seen_at).getTime() < 2 * 60000;
  return fresh && o.rider_lat != null && o.rider_lng != null ? { lat: o.rider_lat, lng: o.rider_lng } : null;
}

/** "5 min away": from the rider's position when we have it, otherwise from the usual delivery time. */
function minutesAway(o: OrderFull) {
  const rider = riderAt(o);
  const left = rider && km(rider, { lat: o.delivery_lat, lng: o.delivery_lng });
  // About 25 km/h through city streets, which run longer than a straight line
  const mins = left != null ? Math.ceil((left * 1.3 * 60) / 25) : Math.round((etaOf(o).getTime() - Date.now()) / 60000);
  return mins >= 1 ? `${left == null ? "About " : ""}${mins} min away` : "Arriving any minute";
}

export default function TrackOrderPage() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const [help, setHelp] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await supabaseBrowser().from("orders").select(ORDER_SELECT).eq("id", id);
    if (error) throw error;
    return data as unknown as OrderFull[];
  }, [id]);
  const { orders, loading, failed, refresh } = useLiveOrders(`track-${id}`, load, { filter: `id=eq.${id}`, pollMs: 15000 });
  const { run, busy } = useOrderAction(refresh);
  const o = orders[0];

  if (loading || !o)
    return (
      <Page title="Order Tracking" back="/customer/orders">
        {loading ? <div className="h-64 animate-pulse rounded-2xl bg-mist" role="status" aria-label="Loading order" /> : failed ? <LoadFailed onRetry={refresh} /> : <Empty title="We couldn't find this order" action={<Link href="/customer/orders" className="btn-primary">My orders</Link>} />}
      </Page>
    );

  const unpaid = o.status === "pending_payment";
  const tooLate = paidTooLate(o);
  const rider = riderAt(o);
  const closed = o.status === "rejected" || o.status === "cancelled";
  const live = !closed && !unpaid;
  const showMap = live && o.status !== "delivered";
  const points: MapPoint[] = [];
  if (o.restaurant?.lat != null && o.restaurant?.lng != null) points.push({ lat: o.restaurant.lat, lng: o.restaurant.lng, kind: "restaurant", label: o.restaurant.name });
  if (rider) points.push({ ...rider, kind: "rider", label: "Your rider" });
  if (o.delivery_lat != null && o.delivery_lng != null) points.push({ lat: o.delivery_lat, lng: o.delivery_lng, kind: "home", label: "Your address" });

  async function dropUnpaid() {
    const { error } = await supabaseBrowser().rpc("cancel_unpaid_order", { p_order_id: id });
    if (error) return toast(errMsg(error), "error");
    toast("Order cancelled");
    refresh();
  }

  const round = "flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-red text-red transition hover:bg-red-soft";
  return (
    <Page title="Order Tracking" back="/customer/orders" right={<button onClick={() => setHelp(true)} className="px-1 py-2 font-semibold text-red">Help</button>}>
      {failed && live && <OfflineNote>No connection. This is the last update we got.</OfflineNote>}
      <div className="md:grid md:grid-cols-[minmax(0,420px)_1fr] md:gap-8">
        <div className="contents md:block md:space-y-6">
          {unpaid ? (
            <div className="mb-5 rounded-2xl bg-warn-light p-5">
              <p className="font-semibold text-warn">{tooLate ? "This order wasn't paid in time" : "Waiting for your payment"}</p>
              <p className="mt-1 text-sm text-ink-muted">
                {tooLate ? "It never reached the restaurant and nothing was charged. You can order again whenever you like." : `The restaurant gets this order once ${pkr(o.total)} is paid with ${PAYMENT_LABEL[o.payment_method]}.`}
              </p>
              <div className="mt-4 flex gap-2">
                <Link href={tooLate ? `/customer/r/${o.restaurant_id}` : `/customer/pay/${o.id}`} className="btn-primary flex-1">{tooLate ? "Order again" : "Pay now"}</Link>
                <button onClick={dropUnpaid} className="btn-secondary">Cancel order</button>
              </div>
            </div>
          ) : closed ? (
            <div className="mb-5 rounded-2xl bg-red-light p-5 text-red">
              <p className="font-semibold">{o.status === "rejected" ? "The restaurant couldn't take this order" : "This order was cancelled"}</p>
              {o.reject_reason && <p className="text-sm">Reason: {o.reject_reason}</p>}
              {o.payment_status === "refund_pending" && <p className="text-sm">Your payment will be refunded.</p>}
            </div>
          ) : (
            <ol aria-label="Order progress" className="mx-auto w-fit pb-3 pt-3 md:mx-0">
              {steps(o).map((s, i, all) => (
                <li key={s.label} aria-current={s.state === "now" ? "step" : undefined} className="flex gap-7">
                  <div className="flex flex-col items-center">
                    <span className={`flex h-11 w-11 items-center justify-center rounded-full ${s.state === "todo" ? "bg-mist" : "bg-red text-white"}`}>
                      {s.state === "done" && <Check size={21} strokeWidth={2.6} aria-hidden />}
                      {s.state === "now" && s.icon && <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-red"><s.icon size={16} strokeWidth={2.4} aria-hidden /></span>}
                      {s.state === "todo" && <span className="h-6 w-6 rounded-full border-2 border-ink-muted bg-white" />}
                    </span>
                    {i < all.length - 1 && <span className={`min-h-[34px] w-0.5 flex-1 ${all[i + 1].state === "todo" ? "bg-line" : "bg-red"}`} />}
                  </div>
                  <div className="pb-5 pt-0.5">
                    <p className={`text-base ${s.state === "now" ? "font-bold" : "text-ink-muted"}`}>{s.label}</p>
                    {s.time && <p className="text-[15px] text-ink-muted">{s.time}</p>}
                  </div>
                </li>
              ))}
            </ol>
          )}

          {showMap && points.length > 0 && <RouteMap points={points} className="-mx-4 h-[330px] !rounded-t-3xl !rounded-b-none md:hidden" />}

          <section className={`${showMap && points.length > 0 ? "relative z-10 -mt-7" : ""} -mx-4 rounded-t-[28px] bg-white px-5 pb-2 pt-6 shadow-sheet md:mx-0 md:mt-0 md:rounded-3xl md:p-6 md:shadow-card`}>
            {o.rider && live && (
              <div className="border-b border-line pb-5">
                <h2 className="mb-3 text-[19px] font-bold">{o.status === "delivered" ? "Delivered by" : o.status === "picked_up" ? "Rider is on the way" : "Your rider"}</h2>
                <div className="flex items-center gap-4">
                  <RiderAvatar size={78} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[17px] font-bold">{o.rider.full_name}</p>
                    <Rating avg={o.rider.rating_avg} count={o.rider.rating_count} />
                    {o.status !== "delivered" && <p className="text-[15px] text-ink-muted">{o.status === "picked_up" ? minutesAway(o) : "Picking up your food"}</p>}
                  </div>
                  {o.rider.phone && o.status !== "delivered" && (
                    <>
                      <a href={`tel:${o.rider.phone}`} aria-label={`Call ${o.rider.full_name}`} className={round}><Phone size={21} fill="currentColor" strokeWidth={0} aria-hidden /></a>
                      <a href={whatsappUrl(o.rider.phone)} target="_blank" rel="noreferrer" aria-label={`Message ${o.rider.full_name} on WhatsApp`} className={round}><MessageCircleMore size={22} aria-hidden /></a>
                    </>
                  )}
                </div>
              </div>
            )}
            <div className={`flex items-start gap-3.5 ${o.rider && live ? "pt-5" : ""}`}>
              <MapPin size={30} className="mt-1 shrink-0 text-red" fill="currentColor" stroke="white" strokeWidth={1.6} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-ink-muted">Delivering to</p>
                <p className="font-bold leading-snug">{deliveryPlace(o)}</p>
                {o.delivery_details && <p className="text-sm text-ink-muted">{o.delivery_details}</p>}
              </div>
            </div>
          </section>

          {o.status === "delivered" && <div className="mt-6 md:mt-0"><RateOrder order={o} onDone={refresh} /></div>}

          <section className="mt-5 rounded-3xl bg-[#F8F7F6] p-5 md:mt-0">
            <h2 className="font-semibold">{o.restaurant?.name}</h2>
            <p className="mb-3 text-sm text-ink-muted">Order #{o.order_no}. {PAYMENT_LABEL[o.payment_method]}, {PAYMENT_STATUS_LABEL[o.payment_status].toLowerCase()}.</p>
            <OrderItemsList order={o} />
          </section>
        </div>

        {showMap && points.length > 0 && <div className="sticky top-[100px] hidden h-[620px] md:block"><RouteMap points={points} className="h-full !rounded-3xl" /></div>}
      </div>

      <HelpSheet open={help} onClose={() => setHelp(false)} order={o} busy={!!busy} onCancel={() => run(o.id, "cancel", {}, "Order cancelled")} />
    </Page>
  );
}

function HelpSheet({ open, onClose, order: o, busy, onCancel }: { open: boolean; onClose: () => void; order: OrderFull; busy: boolean; onCancel: () => Promise<boolean> }) {
  const { data: fees } = useFees();
  const over = ["delivered", "cancelled", "rejected"].includes(o.status);
  const row = "flex min-h-[56px] items-center gap-3 rounded-xl border border-line px-4 font-semibold transition hover:bg-mist";
  return (
    <Sheet open={open} onClose={onClose} title={`Help with order #${o.order_no}`}>
      <div className="space-y-2.5">
        {o.rider?.phone && !over && (
          <a href={`tel:${o.rider.phone}`} className={row}><Phone size={19} className="text-red" aria-hidden /> Call {o.rider.full_name.split(" ")[0]}, your rider</a>
        )}
        {fees?.support_phone && (
          <a href={whatsappUrl(fees.support_phone)} target="_blank" rel="noreferrer" className={row}><MessageCircleMore size={19} className="text-red" aria-hidden /> Message KhaoJi on WhatsApp</a>
        )}
        {o.status === "placed" ? (
          <button
            className="btn-danger min-h-[52px] w-full"
            disabled={busy}
            onClick={async () => {
              if (await onCancel()) onClose();
            }}
          >
            Cancel this order
          </button>
        ) : (
          <p className="rounded-xl bg-mist px-4 py-3 text-sm text-ink-muted">
            {over
              ? o.status === "delivered"
                ? "Something wrong with the food? Tell us in the rating box on this page."
                : "This order is closed. You can order again from My orders."
              : o.status === "pending_payment"
                ? "This order hasn't been paid, so the restaurant hasn't seen it yet. You can cancel it on this page."
                : "The restaurant has already accepted this order, so it can't be cancelled from here any more."}
          </p>
        )}
      </div>
    </Sheet>
  );
}
