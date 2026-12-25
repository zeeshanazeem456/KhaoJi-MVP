"use client";
import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

const EVERY_MS = 10000;

/**
 * Sends the rider's position for the orders they are delivering right now, at most every 10 seconds.
 * Nothing is sent when the list is empty, and the database forgets the position after delivery.
 */
export function useShareLocation(orderIds: string[]) {
  const [sharing, setSharing] = useState(false);
  const last = useRef(0);
  const key = orderIds.join();

  useEffect(() => {
    if (!key || !("geolocation" in navigator)) return setSharing(false);
    last.current = 0;
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        setSharing(true);
        if (Date.now() - last.current < EVERY_MS) return;
        last.current = Date.now();
        key.split(",").forEach((id) => supabaseBrowser().rpc("rider_ping", { p_order_id: id, p_lat: coords.latitude, p_lng: coords.longitude }).then(() => {}));
      },
      () => setSharing(false),
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [key]);

  return sharing;
}
