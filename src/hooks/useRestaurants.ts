"use client";
import { useEffect, useMemo, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Restaurant } from "@/lib/types";
import { km } from "@/lib/format";
import { useAddresses } from "@/components/Addresses";
import { useSettings } from "./useSettings";

/** Active restaurants, sorted open-first then nearest to the selected address. */
export function useRestaurants() {
  const [list, setList] = useState<Restaurant[] | null>(null);
  const { selected } = useAddresses();
  const { settings } = useSettings();

  useEffect(() => {
    supabaseBrowser()
      .from("restaurants")
      .select("*")
      .eq("is_active", true)
      .then(({ data }) => setList((data as Restaurant[]) ?? []));
  }, []);

  const withDistance = useMemo(() => {
    if (!list) return null;
    const here = selected ? { lat: selected.lat, lng: selected.lng } : { lat: null, lng: null };
    return list
      .map((r) => ({ r, d: km(here, r) }))
      .sort((a, b) => Number(b.r.is_open) - Number(a.r.is_open) || (a.d ?? 1e9) - (b.d ?? 1e9) || b.r.rating_count - a.r.rating_count);
  }, [list, selected]);

  return { restaurants: withDistance, fee: settings?.delivery_fee ?? null };
}
