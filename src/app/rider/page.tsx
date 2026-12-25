"use client";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { OrderFull, Profile } from "@/lib/types";
import { deliveryPlace, directionsUrl, errMsg, ORDER_SELECT, pkr, timeAgo } from "@/lib/format";
import { ArrowDown, Banknote, Bike, MapPin, Navigation, Phone, Power, Store } from "lucide-react";
import { beep, useLiveOrders } from "@/hooks/useLiveOrders";
import { useOrderAction } from "@/hooks/useOrderAction";
import { useSettings } from "@/hooks/useSettings";
import { useShareLocation } from "@/hooks/useShareLocation";
import { StatusBadge } from "@/components/StatusBadge";
import { OfflineNote } from "@/components/OfflineNote";
import { OrderItemsList } from "@/components/OrderItemsList";
import { Empty } from "@/components/Empty";
import { useToast } from "@/components/Toast";

export default function RiderHomePage() {
  const toast = useToast();
  const { settings } = useSettings();
  const [me, setMe] = useState<Profile | null>(null);

  useEffect(() => {
    (async () => {
      const sb = supabaseBrowser();
      const {
        data: { user },
      } = await sb.auth.getUser();
      if (!user) return;
      const { data } = await sb.from("profiles").select("*").eq("id", user.id).single();
      setMe(data as Profile);
    })();
  }, []);

  const load = useCallback(async () => {
    const { data, error } = await supabaseBrowser()
      .from("orders")
      .select(ORDER_SELECT)
      .in("status", ["preparing", "ready", "picked_up"])
      .order("created_at", { ascending: true });
    if (error) throw error;
    return data as unknown as OrderFull[];
  }, []);

  const { orders, failed, refresh } = useLiveOrders("rider", load, {
    pollMs: 10000,
    enabled: !!me,
    onNew: (o) => {
      if (!o.rider_id && me?.is_online) {
        beep();
        toast(`New delivery from ${o.restaurant?.name}`, "info");
      }
    },
  });
  const { run, busy } = useOrderAction(refresh);

  async function toggleOnline() {
    if (!me) return;
    const { error } = await supabaseBrowser().from("profiles").update({ is_online: !me.is_online }).eq("id", me.id);
    if (error) return toast(errMsg(error), "error");
    setMe({ ...me, is_online: !me.is_online });
    refresh();
  }

  const mine = me ? orders.filter((o) => o.rider_id === me.id) : [];
  const sharing = useShareLocation(mine.filter((o) => o.status === "picked_up").map((o) => o.id));

  if (!me) return <div className="h-40 animate-pulse rounded-3xl bg-mist" aria-label="Loading" />;

  const available = orders.filter((o) => !o.rider_id);

  return (
    <div className="space-y-8">
      <button
        onClick={toggleOnline}
        role="switch"
        aria-checked={me.is_online}
        className={`flex w-full items-center gap-4 rounded-3xl border border-red/40 p-5 text-left shadow-card transition ${
          me.is_online ? "bg-ok text-white" : "bg-white"
        }`}
      >
        <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${me.is_online ? "bg-white text-ok" : "bg-ink text-white"}`}>
          <Power size={26} aria-hidden />
        </span>
        <span className="flex-1">
          <span className="font-bold leading-tight block text-xl">{me.is_online ? "You're online" : "You're offline"}</span>
          <span className={`block text-sm ${me.is_online ? "text-white/90" : "text-ink-muted"}`}>
            {me.is_online ? "Tap to stop taking deliveries." : "Tap to start taking deliveries."}
          </span>
        </span>
      </button>

      {failed && <OfflineNote>No connection. New deliveries won't show here until the internet is back.</OfflineNote>}
      {settings && (
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-warn-light p-3">
            <p className="font-bold text-xl">{pkr(settings.rider_base_pay)}</p>
            <p className="text-xs text-ink-muted">every delivery</p>
          </div>
          <div className="rounded-2xl bg-warn-light p-3">
            <p className="font-bold text-xl">+{pkr(settings.peak_bonus)}</p>
            <p className="text-xs text-ink-muted">rush hour, {settings.peak_start.slice(0, 5)} to {settings.peak_end.slice(0, 5)}</p>
          </div>
          <div className="rounded-2xl bg-warn-light p-3">
            <p className="font-bold text-xl">+{pkr(settings.daily_target_bonus)}</p>
            <p className="text-xs text-ink-muted">at {settings.daily_target} trips a day</p>
          </div>
        </div>
      )}

      {mine.length > 0 && (
        <section className="space-y-3">
          <h2 className="h2">Your delivery</h2>
          {mine.map((o) => {
            const isBusy = !!busy && busy.startsWith(o.id);
            const cod = o.payment_method === "cod";
            return (
              <article key={o.id} className="overflow-hidden rounded-3xl border border-red/40">
                <div className="flex items-center justify-between bg-info px-5 py-3 text-white">
                  <p className="font-bold text-xl">#{o.order_no}</p>
                  <StatusBadge status={o.status} />
                </div>
                <div className="space-y-1 p-5">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-light text-red"><Store size={17} aria-hidden /></span>
                    <div className="flex-1">
                      <p className="text-sm text-ink-muted">Pick up from</p>
                      <p className="text-base font-bold">{o.restaurant?.name}</p>
                      {o.restaurant?.address && <p className="text-sm text-ink-muted">{o.restaurant.address}</p>}
                      <a href={directionsUrl(o.restaurant?.lat ?? null, o.restaurant?.lng ?? null, o.restaurant?.address)} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-red"><Navigation size={14} aria-hidden /> Directions</a>
                    </div>
                  </div>
                  <ArrowDown size={18} className="ml-2 text-ink-muted" aria-hidden />
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red text-white"><MapPin size={17} aria-hidden /></span>
                    <div className="flex-1">
                      <p className="text-sm text-ink-muted">Deliver to</p>
                      <p className="text-base font-bold">{deliveryPlace(o)}</p>
                      {o.delivery_details && <p className="text-sm text-ink-muted">{o.delivery_details}</p>}
                      <p className="text-sm">
                        {o.customer?.full_name}
                        {o.customer?.phone && (
                          <a className="ml-2 inline-flex items-center gap-1 font-semibold text-red" href={`tel:${o.customer.phone}`}>
                            <Phone size={13} aria-hidden /> {o.customer.phone}
                          </a>
                        )}
                      </p>
                      <a href={directionsUrl(o.delivery_lat, o.delivery_lng, o.delivery_address)} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-red"><Navigation size={14} aria-hidden /> Directions</a>
                    </div>
                  </div>
                  <p className={`!mt-4 flex items-center gap-2 rounded-xl px-3 py-2.5 font-semibold ${cod ? "bg-warn-light" : "bg-ok-light text-ok"}`}>
                    <Banknote size={18} aria-hidden />
                    {cod ? `Collect ${pkr(o.total)} in cash` : "Already paid online. Collect nothing."}
                  </p>
                  <div className="!mt-4"><OrderItemsList order={o} showTotals={false} /></div>
                  <div className="!mt-5">
                    {o.status === "preparing" && <p className="rounded-xl bg-info-light px-3 py-2.5 text-sm font-semibold text-info">Still cooking. Head to the restaurant now.</p>}
                    {o.status === "ready" && (
                      <button className="btn-primary min-h-[56px] w-full text-base" disabled={isBusy} onClick={() => run(o.id, "picked_up", {}, "Picked up")}>
                        I've picked it up
                      </button>
                    )}
                    {o.status === "picked_up" && (
                      <p className="mb-3 text-center text-sm text-ink-muted">{sharing ? "The customer can see you on the map until you deliver." : "Allow location so the customer can see you coming."}</p>
                    )}
                    {o.status === "picked_up" && (
                      <button className="btn min-h-[56px] w-full border border-red/40 bg-ok text-base text-white shadow-card" disabled={isBusy} onClick={() => run(o.id, "delivered", {}, "Delivered! Earnings added.")}>
                        Delivered{cod ? `, ${pkr(o.total)} collected` : ""}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      <section>
        <h2 className="h2 mb-3 flex items-center gap-2">
          Deliveries you can take
          {me.is_online && <span className="flex h-7 min-w-[28px] items-center justify-center rounded-full bg-ink px-2 text-sm text-white tabular-nums">{available.length}</span>}
        </h2>
        {!me.is_online ? (
          <Empty icon={Power} title="Go online to see deliveries" hint="New pickups from restaurants near you show up here." />
        ) : available.length === 0 ? (
          <Empty icon={Bike} title="No pickups right now" hint="Stay online. New ones appear here with a beep." />
        ) : (
          <ul className="space-y-3">
            {available.map((o) => (
              <li key={o.id} className="rounded-2xl border border-line p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold">{o.restaurant?.name}</p>
                    <p className="flex items-center gap-1 text-ink-muted"><MapPin size={14} aria-hidden /> to {deliveryPlace(o)}</p>
                  </div>
                  {settings && <p className="whitespace-nowrap text-xl font-bold text-ok">{pkr(settings.rider_base_pay)}</p>}
                </div>
                <p className="mt-2 text-sm text-ink-muted">
                  {o.status === "ready" ? "Packed and waiting" : "Being cooked"}, ordered {timeAgo(o.created_at)}. {o.payment_method === "cod" ? `Collect ${pkr(o.total)} cash.` : "Prepaid."}
                </p>
                <button className="btn-primary mt-3 w-full" disabled={!!busy} onClick={() => run(o.id, "claim", {}, "It's yours. Head to the restaurant.")}>
                  Take this delivery
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
