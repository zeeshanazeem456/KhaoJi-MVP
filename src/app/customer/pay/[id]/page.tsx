"use client";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Order } from "@/lib/types";
import { errMsg, paidTooLate, PAYMENT_LABEL, pkr } from "@/lib/format";
import { useCart } from "@/components/Cart";
import { useToast } from "@/components/Toast";
import { LoadFailed } from "@/components/customer/LoadFailed";
import { Page } from "@/components/customer/Page";

/**
 * SANDBOX payment screen.
 * Real JazzCash/Easypaisa: redirect to the gateway from a server route / Edge Function,
 * and confirm the order in the gateway's signed callback. See README → "Going live with payments".
 */
export default function PayPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { cart, clear } = useCart();
  const [order, setOrder] = useState<Order | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabaseBrowser().from("orders").select("*").eq("id", id).single();
    setFailed(!!error);
    if (data) setOrder(data as Order);
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);

  // Already paid, too late, or not a wallet order: go to tracking
  const payable = !!order && order.status === "pending_payment" && !paidTooLate(order);
  useEffect(() => {
    if (order && !payable) router.replace(`/customer/orders/${id}`);
  }, [order, payable, id, router]);

  async function confirm(success: boolean) {
    setBusy(true);
    const { error } = await supabaseBrowser().rpc("sandbox_confirm_payment", { p_order_id: id, p_success: success });
    setBusy(false);
    if (error) return toast(errMsg(error), "error");
    if (success) {
      toast("Paid. Your order is on its way to the kitchen.");
      if (cart?.restaurant_id === order?.restaurant_id) clear();
      return router.replace(`/customer/orders/${id}`);
    }
    toast("The payment didn't go through. Your cart is still here, so try again or pay cash.", "error");
    router.replace(cart ? "/customer/checkout" : `/customer/orders/${id}`);
  }

  if (!payable)
    return (
      <Page title="Payment" back={`/customer/orders/${id}`} narrow>
        {failed && !order ? <LoadFailed onRetry={load} /> : <div className="h-48 animate-pulse rounded-3xl bg-mist" role="status" aria-label="Loading" />}
      </Page>
    );

  const wallet = PAYMENT_LABEL[order.payment_method];
  return (
    <Page title="Payment" back={`/customer/orders/${id}`} narrow>
      <div className="mx-auto max-w-sm">
        <div className={`rounded-3xl ${order.payment_method === "jazzcash" ? "bg-red" : "bg-ok"} p-6 text-white`}>
          <p className="font-semibold">{wallet}</p>
          <p className="mt-8 text-white/85">Paying KhaoJi for order #{order.order_no}</p>
          <p className="text-4xl font-bold">{pkr(order.total)}</p>
        </div>
        <p className="mt-4 rounded-xl bg-info-light px-4 py-3 text-sm text-info">Test mode: this screen stands in for the wallet app. No real money moves.</p>
        <div className="mt-5 space-y-3">
          <button className="btn-primary min-h-[56px] w-full text-base" disabled={busy} onClick={() => confirm(true)}>Pay {pkr(order.total)}</button>
          <button className="btn-danger w-full" disabled={busy} onClick={() => confirm(false)}>Simulate a failed payment</button>
        </div>
      </div>
    </Page>
  );
}
