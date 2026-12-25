import type { OrderStatus, PaymentMethod, PaymentStatus } from "./types";

export const pkr = (n: number) => `Rs ${Math.round(n).toLocaleString("en-PK")}`;

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: "Awaiting payment",
  placed: "Placed",
  accepted: "Accepted",
  preparing: "Preparing",
  ready: "Ready for pickup",
  picked_up: "On the way",
  delivered: "Delivered",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

export const STATUS_COLOR: Record<OrderStatus, string> = {
  pending_payment: "bg-mist text-ink-muted",
  placed: "bg-warn-light text-warn",
  accepted: "bg-info-light text-info",
  preparing: "bg-info-light text-info",
  ready: "bg-info text-white",
  picked_up: "bg-red-light text-red",
  delivered: "bg-ok-light text-ok",
  rejected: "bg-red text-white",
  cancelled: "bg-mist text-ink-muted",
};

/** The happy path, in order — used for the tracking timeline. */
export const FLOW: OrderStatus[] = ["placed", "accepted", "preparing", "ready", "picked_up", "delivered"];

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  cod: "Cash on Delivery",
  jazzcash: "JazzCash",
  easypaisa: "Easypaisa",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: "Unpaid",
  paid: "Paid",
  failed: "Failed",
  refund_pending: "Refund due",
  refunded: "Refunded",
};

export function timeAgo(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(iso).toLocaleDateString("en-PK", { day: "numeric", month: "short" });
}

/** Turns a Supabase/Postgres error into a short message for the user. */
export function errMsg(e: unknown) {
  const text = e && typeof e === "object" && "message" in e ? String((e as { message: string }).message) : "";
  if (/failed to fetch|load failed|networkerror/i.test(text)) return "We couldn't reach KhaoJi. Check your internet and try again.";
  return text || "Something went wrong";
}

/** Select string for orders with everything the screens show. */
export const ORDER_SELECT =
  "*, restaurant:restaurants(id,name,cuisine,logo_url,cover_url,address,lat,lng,est_delivery_mins), drop_point:drop_points(id,name), review:reviews(id,restaurant_rating,rider_rating), order_items(*), customer:profiles!orders_customer_id_fkey(full_name,phone), rider:profiles!orders_rider_id_fkey(full_name,phone,rating_avg,rating_count)";

/** Restaurant columns that guests may read (see migrations/003). */
export const RESTAURANT_SELECT =
  "id,name,description,cuisine,is_open,est_delivery_mins,min_order,logo_url,cover_url,address,lat,lng,rating_avg,rating_count";

/** "25–35 min" around the restaurant's usual time. */
export const etaRange = (mins: number) => `${Math.max(5, mins - 5)}–${mins + 5} min`;

/** WhatsApp chat link for a Pakistani mobile number: 0300 1234567 → 923001234567. */
export const whatsappUrl = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "").replace(/^0/, "92")}`;

/** Where the order is going: street address, or an old campus drop point. */
export function deliveryPlace(o: { delivery_address?: string | null; drop_point?: { name: string } | null }) {
  return o.delivery_address || o.drop_point?.name || "—";
}

/** "12:15 PM", in Pakistan's time wherever the phone is. */
export function timeOf(iso: string | null) {
  return iso ? new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" }) : "";
}

/** Distance in km between two points (haversine). */
export function km(a: { lat: number | null; lng: number | null }, b: { lat: number | null; lng: number | null }) {
  if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) return null;
  const R = 6371, toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const directionsUrl = (lat: number | null, lng: number | null, text?: string | null) =>
  lat != null && lng != null
    ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text ?? "")}`;

/** Only lets redirects stay on this site. Browsers skip tabs and line breaks in links, so those are refused too. */
export const safePath = (path: string | null | undefined) => (path && /^\/(?![/\\])[^\x00-\x1f]*$/.test(path) ? path : "/");

/** A wallet order can be paid for 30 minutes (the database checks this too). */
export const paidTooLate = (o: { status: OrderStatus; created_at: string }) => o.status === "pending_payment" && Date.now() - new Date(o.created_at).getTime() > 30 * 60000;
