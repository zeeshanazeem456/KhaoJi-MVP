"use client";
import { useMemo } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { PublicRestaurant } from "@/lib/types";
import { km, RESTAURANT_SELECT } from "@/lib/format";
import { useAddresses } from "@/components/Addresses";
import { useCached } from "./useCached";

/** Active restaurants: open ones first, then nearest to the selected address. */
export function useRestaurants() {
  const { selected } = useAddresses();
  const { data, failed, reload } = useCached("restaurants", async () => {
    const { data, error } = await supabaseBrowser().from("restaurants").select(RESTAURANT_SELECT).eq("is_active", true);
    if (error) throw error;
    return data as unknown as PublicRestaurant[];
  });

  const restaurants = useMemo(() => {
    if (!data) return null;
    const far = (r: PublicRestaurant) => (selected ? km(selected, r) : null) ?? 1e9;
    return [...data].sort((a, b) => Number(b.is_open) - Number(a.is_open) || far(a) - far(b) || b.rating_count - a.rating_count || a.name.localeCompare(b.name));
  }, [data, selected]);

  return { restaurants, failed, reload };
}
