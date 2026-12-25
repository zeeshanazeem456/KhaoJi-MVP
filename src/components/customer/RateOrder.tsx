"use client";
import { useState } from "react";
import { Star } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg } from "@/lib/format";
import type { OrderFull } from "@/lib/types";
import { StarInput } from "@/components/Stars";
import { useToast } from "@/components/Toast";

const WORDS = ["", "Bad", "Not great", "Okay", "Good", "Loved it"];

/** Shown on a delivered order until the customer rates it. */
export function RateOrder({ order, onDone }: { order: OrderFull; onDone: () => void }) {
  const toast = useToast();
  const [food, setFood] = useState(0);
  const [rider, setRider] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  if (order.review) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-ok-light p-4 text-sm text-ok">
        <Star size={20} className="fill-star text-star" aria-hidden />
        You rated {order.restaurant?.name} {order.review.restaurant_rating} out of 5. Thanks!
      </div>
    );
  }

  async function submit() {
    if (!food) return toast("Tap the stars to rate the food", "error");
    setBusy(true);
    const { error } = await supabaseBrowser().rpc("submit_review", {
      p_order_id: order.id,
      p_restaurant_rating: food,
      p_rider_rating: rider || null,
      p_comment: comment,
    });
    setBusy(false);
    if (error) return toast(errMsg(error), "error");
    toast("Thanks for rating!");
    onDone();
  }

  return (
    <section className="rounded-3xl p-5 shadow-card">
      <h2 className="h2">How was your order?</h2>
      <p className="mt-0.5 text-sm text-ink-muted">Your rating helps other customers choose.</p>
      <div className="mt-4">
        <p className="text-sm font-semibold">Food from {order.restaurant?.name}</p>
        <div className="flex items-center gap-3">
          <StarInput value={food} onChange={setFood} label="Rate the food" />
          <span className="text-sm text-ink-muted">{WORDS[food]}</span>
        </div>
      </div>
      {order.rider && (
        <div className="mt-3">
          <p className="text-sm font-semibold">Delivery by {order.rider.full_name.split(" ")[0]} <span className="font-normal text-ink-muted">(optional)</span></p>
          <StarInput value={rider} onChange={setRider} label="Rate the rider" size={26} />
        </div>
      )}
      <label htmlFor="comment" className="label mt-3">Anything to add? <span className="font-normal text-ink-muted">(optional)</span></label>
      <textarea id="comment" className="input py-3" rows={2} maxLength={500} placeholder="Hot and fresh, biryani was perfect…" value={comment} onChange={(e) => setComment(e.target.value)} />
      <button className="btn-primary mt-4 w-full" disabled={busy || !food} onClick={submit}>
        {busy ? "Sending…" : "Submit rating"}
      </button>
    </section>
  );
}
