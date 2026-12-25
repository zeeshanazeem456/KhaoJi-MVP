import Link from "next/link";
import type { PublicRestaurant } from "@/lib/types";
import { cuisineIcon, cuisineTags } from "@/lib/categories";
import { etaRange, pkr } from "@/lib/format";
import { coverOf } from "@/lib/photos";
import { useFees } from "@/hooks/useFees";
import { HeartButton } from "@/components/Favourites";
import { FoodImage } from "@/components/FoodImage";
import { Rating } from "@/components/Stars";

export const Dot = () => <span aria-hidden className="mx-1.5">•</span>;

/** "Pakistani • Desi • BBQ" */
export function Tags({ cuisine }: { cuisine: string }) {
  return cuisineTags(cuisine).map((t, i) => <span key={t}>{i > 0 && <Dot />}{t}</span>);
}

function TimeAndFee({ r }: { r: PublicRestaurant }) {
  const { data: fees } = useFees();
  return (
    <p className="truncate text-[13px] text-ink-muted md:text-sm">
      {r.is_open ? etaRange(r.est_delivery_mins) : <span className="font-semibold text-ink">Closed now</span>}
      {fees && <><Dot />{pkr(fees.delivery_fee)}</>}
    </p>
  );
}

/** Photo on top: "Popular near you" on phones, the restaurant grid on desktop. */
export function RestaurantCard({ r, className = "" }: { r: PublicRestaurant; className?: string }) {
  return (
    <article className={`group relative md:overflow-hidden md:rounded-2xl md:bg-white md:shadow-card md:transition md:hover:-translate-y-0.5 ${r.is_open ? "" : "opacity-60"} ${className}`}>
      <Link href={`/customer/r/${r.id}`} className="block rounded-2xl">
        <FoodImage src={coverOf(r, true)} alt="" icon={cuisineIcon(r.cuisine)} className="aspect-[10/7] w-full md:aspect-[2/1]" rounded="rounded-2xl md:rounded-none" iconSize={40} />
        <div className="space-y-0.5 pt-2.5 md:space-y-1 md:px-5 md:pb-5 md:pt-4">
          <h3 className="truncate font-bold group-hover:text-red md:text-lg md:leading-snug">{r.name}</h3>
          <Rating avg={r.rating_avg} count={r.rating_count} />
          <p className="hidden truncate text-sm text-ink-muted md:block"><Tags cuisine={r.cuisine} /></p>
          <TimeAndFee r={r} />
        </div>
      </Link>
      <HeartButton id={r.id} name={r.name} look="boxed" className="!absolute right-3 top-3 !hidden md:!flex" />
    </article>
  );
}

/** Photo on the left: the restaurant list on phones. */
export function RestaurantRow({ r, dish }: { r: PublicRestaurant; dish?: string }) {
  return (
    <li className={`relative ${r.is_open ? "" : "opacity-60"}`}>
      <Link href={`/customer/r/${r.id}`} className="group flex gap-4 py-3.5">
        <FoodImage src={coverOf(r, true)} alt="" icon={cuisineIcon(r.cuisine)} className="h-[116px] w-[116px] shrink-0" rounded="rounded-2xl" iconSize={34} />
        <div className="min-w-0 flex-1 space-y-1 self-center pr-1">
          <h3 className="truncate pr-10 text-[17px] font-bold leading-snug group-hover:text-red">{r.name}</h3>
          <Rating avg={r.rating_avg} count={r.rating_count} />
          <p className="truncate text-sm text-ink-muted"><Tags cuisine={r.cuisine} /></p>
          <TimeAndFee r={r} />
          {dish && <p className="truncate text-[13px] font-medium text-red">{dish}</p>}
        </div>
      </Link>
      <HeartButton id={r.id} name={r.name} className="!absolute -right-2 top-2.5" />
    </li>
  );
}
