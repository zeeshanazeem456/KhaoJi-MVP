"use client";
import { supabaseBrowser } from "@/lib/supabase/client";
import { pkr } from "@/lib/format";
import type { PromoCode } from "@/lib/types";
import { useCached } from "./useCached";

/** Promo codes that work right now. Guests can see them too. */
export function useOffers() {
  const { data, failed, reload } = useCached("offers", async () => {
    // Admins can also read switched-off codes, so ask for live ones only
    const { data, error } = await supabaseBrowser().from("promo_codes").select("*").eq("is_active", true).order("created_at", { ascending: false });
    if (error) throw error;
    return data as PromoCode[];
  });
  return { offers: data, failed, reload };
}

/** "Orders over Rs 500 · first order only · until 31 Dec" */
export function offerRules(o: PromoCode) {
  return [
    o.min_order > 0 ? `Orders over ${pkr(o.min_order)}` : "Any order",
    o.kind === "percent" && o.max_discount ? `up to ${pkr(o.max_discount)} off` : null,
    o.first_order_only ? "first order only" : o.per_customer > 1 ? `${o.per_customer} times each` : "once each",
    o.ends_at ? `until ${new Date(o.ends_at).toLocaleDateString("en-PK", { day: "numeric", month: "short" })}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
