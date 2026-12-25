"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

const EVERY_MS = 10000;
const REPEAT_MS = 40000;

/**
 * Sends the rider's position for the orders they are delivering right now, at most every 10 seconds.
 * Nothing is sent when the list is empty, and the database forgets the position after delivery.
 */
export function useShareLocation(orderIds: string[]) {
  const [sharing, setSharing] = useState(false);
  const key = orderIds.join();

  useEffect(() => {
    if (!key || !("geolocation" in navigator)) return setSharing(false);
    let here: GeolocationCoordinates | null = null;
    let sent = 0;
    const send = (after: number) => {
      if (!here || Date.now() - sent < after) return;
      sent = Date.now();
      const spot = { p_lat: here.latitude, p_lng: here.longitude };
      key.split(",").forEach((id) => supabaseBrowser().rpc("rider_ping", { p_order_id: id, ...spot }).then(() => {}));
    };
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        here = coords;
        setSharing(true);
        send(EVERY_MS);
      },
      () => {
        here = null;
        setSharing(false);
      },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    // Phones go quiet while the rider stands still. Without a repeat the customer would lose them on the map.
    const repeat = setInterval(() => send(REPEAT_MS), 10000);
    return () => {
      navigator.geolocation.clearWatch(watch);
      clearInterval(repeat);
    };
  }, [key]);

  return sharing;
}
