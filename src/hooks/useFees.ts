"use client";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { AppSettings } from "@/lib/types";
import { useCached } from "./useCached";

type Fees = Pick<AppSettings, "delivery_fee" | "platform_fee" | "support_phone">;

/** What shoppers pay on top of the food. Guests can read this too. */
export function useFees(): Fees | null {
  const { data } = useCached("fees", async () => {
    const { data, error } = await supabaseBrowser().from("app_settings").select("delivery_fee,platform_fee,support_phone").eq("id", 1).single();
    if (error) throw error;
    return data as Fees;
  });
  return data;
}
