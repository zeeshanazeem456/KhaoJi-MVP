import { pkr } from "@/lib/format";
import type { OrderFull } from "@/lib/types";

export function OrderItemsList({ order, showTotals = true, large = false }: { order: OrderFull; showTotals?: boolean; large?: boolean }) {
  return (
    <div className={large ? "text-base" : "text-sm"}>
      <ul className="space-y-1.5">
        {order.order_items?.map((i) => (
          <li key={i.id} className="flex justify-between gap-3">
            <span>
              <span className="mr-1.5 font-semibold text-red">{i.qty}×</span>
              {i.name}
            </span>
            <span className="tabular-nums text-ink-muted">{pkr(i.price * i.qty)}</span>
          </li>
        ))}
      </ul>
      {order.note && <p className="mt-2.5 rounded-lg bg-warn-light px-3 py-2 text-sm text-warn">Note: {order.note}</p>}
      {showTotals && (
        <dl className="mt-3 space-y-1 border-t border-dashed border-line pt-3">
          <div className="flex justify-between text-ink-muted"><dt>Subtotal</dt><dd className="tabular-nums">{pkr(order.subtotal)}</dd></div>
          <div className="flex justify-between text-ink-muted"><dt>Delivery fee</dt><dd className="tabular-nums">{pkr(order.delivery_fee)}</dd></div>
          <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd className="tabular-nums text-red">{pkr(order.total)}</dd></div>
        </dl>
      )}
    </div>
  );
}
