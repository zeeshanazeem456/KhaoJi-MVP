import Link from "next/link";
import { Clock, MapPin } from "lucide-react";
import type { Restaurant } from "@/lib/types";
import { cuisineIcon, cuisineTags } from "@/lib/categories";
import { FoodImage } from "@/components/FoodImage";
import { Rating } from "@/components/Stars";

export function distanceLabel(d: number | null) {
  if (d == null) return null;
  return d < 1 ? `${Math.round(d * 1000)} m` : `${d.toFixed(1)} km`;
}

/** Vertical photo card — "Popular near you". */
export function RestaurantCard({ r, distance, fee }: { r: Restaurant; distance: number | null; fee: number | null }) {
  return (
    <Link href={`/customer/r/${r.id}`} className={`group block w-[168px] shrink-0 sm:w-auto ${r.is_open ? "" : "opacity-60"}`}>
      <div className="relative">
        <FoodImage src={r.cover_url} alt={r.name} icon={cuisineIcon(r.cuisine)} className="aspect-[4/3] w-full" iconSize={34} />
        {!r.is_open && <span className="chip absolute left-2 top-2 bg-ink text-white">Closed</span>}
      </div>
      <p className="mt-2 truncate font-semibold group-hover:text-red">{r.name}</p>
      <Rating avg={r.rating_avg} count={r.rating_count} />
      <p className="truncate text-xs text-ink-muted">{cuisineTags(r.cuisine).join(" · ")}</p>
      <p className="mt-0.5 flex items-center gap-2 text-xs text-ink-muted">
        <span className="flex items-center gap-1"><Clock size={12} aria-hidden />{r.est_delivery_mins} min</span>
        {fee != null && <span>Rs {fee}</span>}
        {distanceLabel(distance) && <span className="flex items-center gap-0.5"><MapPin size={12} aria-hidden />{distanceLabel(distance)}</span>}
      </p>
    </Link>
  );
}

/** Horizontal row — restaurant listing. */
export function RestaurantRow({ r, distance, fee }: { r: Restaurant; distance: number | null; fee: number | null }) {
  return (
    <li>
      <Link href={`/customer/r/${r.id}`} className={`group flex gap-3.5 py-3 ${r.is_open ? "" : "opacity-60"}`}>
        <FoodImage src={r.cover_url} alt={r.name} icon={cuisineIcon(r.cuisine)} className="h-[92px] w-[108px] shrink-0" />
        <div className="min-w-0 flex-1 py-0.5">
          <p className="truncate font-semibold group-hover:text-red">{r.name}</p>
          <Rating avg={r.rating_avg} count={r.rating_count} />
          <p className="truncate text-sm text-ink-muted">{cuisineTags(r.cuisine).join(" · ")}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-xs text-ink-muted">
            {r.is_open ? <span className="flex items-center gap-1"><Clock size={12} aria-hidden />{r.est_delivery_mins} min</span> : <span className="font-semibold text-ink">Closed now</span>}
            {fee != null && <span>Rs {fee} delivery</span>}
            {distanceLabel(distance) && <span>{distanceLabel(distance)} away</span>}
          </p>
        </div>
      </Link>
    </li>
  );
}
