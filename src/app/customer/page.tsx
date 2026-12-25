"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Bell, ChevronDown, MapPin, MoreHorizontal, Search } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { CATEGORIES, categoryImage } from "@/lib/categories";
import { photo } from "@/lib/photos";
import { shortAddress, useAddresses } from "@/components/Addresses";
import { AddressSheet } from "@/components/customer/AddressSheet";
import { RestaurantCard } from "@/components/customer/RestaurantCards";
import { FoodImage } from "@/components/FoodImage";
import { Logo } from "@/components/Logo";
import { useRestaurants } from "@/hooks/useRestaurants";

export default function HomePage() {
  const { selected, loaded } = useAddresses();
  const { restaurants, fee } = useRestaurants();
  const [sheet, setSheet] = useState(false);
  const [activeOrders, setActiveOrders] = useState(0);

  useEffect(() => {
    supabaseBrowser()
      .from("orders")
      .select("id", { count: "exact", head: true })
      .in("status", ["placed", "accepted", "preparing", "ready", "picked_up"])
      .then(({ count }) => setActiveOrders(count ?? 0));
  }, []);

  const hero = photo("hero");

  return (
    <div className="space-y-7">
      {/* Mobile header */}
      <div className="flex items-center justify-between sm:hidden">
        <Logo size={30} />
        <Link href="/customer/orders" aria-label={activeOrders ? `${activeOrders} order in progress` : "My orders"} className="relative flex h-10 w-10 items-center justify-center rounded-full text-red hover:bg-red-soft">
          <Bell size={22} aria-hidden />
          {activeOrders > 0 && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-red" />}
        </Link>
      </div>

      <div className="space-y-3">
        <button onClick={() => setSheet(true)} className="flex items-center gap-2 text-left">
          <MapPin size={22} className="shrink-0 text-red" aria-hidden />
          <span>
            <span className="block text-xs text-ink-muted">Deliver to</span>
            <span className="flex items-center gap-1 font-semibold">
              {loaded ? shortAddress(selected) : "…"}
              <ChevronDown size={16} className="text-red" aria-hidden />
            </span>
          </span>
        </button>
        <Link href="/customer/restaurants?focus=1" className="flex min-h-[48px] items-center gap-3 rounded-xl bg-mist px-4 text-sm text-ink-faint">
          <Search size={18} aria-hidden /> Search restaurants, cuisines or dishes…
        </Link>
      </div>

      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-ink text-white">
        {hero ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={hero} alt="" className="absolute inset-y-0 right-0 h-full w-3/5 object-cover sm:w-1/2" />
        ) : (
          <div aria-hidden className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-red/40 blur-2xl" />
        )}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-transparent" />
        <div className="relative max-w-[62%] p-5 sm:max-w-md sm:p-8">
          <h1 className="text-[22px] font-bold leading-tight sm:text-4xl">Cravings? We&apos;ve got you.</h1>
          <p className="mt-2 text-sm text-white/80 sm:text-base">Authentic desi flavours from your favourite restaurants.</p>
          <Link href="/customer/restaurants" className="btn-primary mt-4 min-h-[40px] whitespace-nowrap px-4 text-sm">
            Explore restaurants <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </section>

      {/* Categories */}
      <section aria-label="Categories" className="grid grid-cols-4 gap-x-3 gap-y-4 sm:grid-cols-8">
        {CATEGORIES.map((c) => (
          <Link key={c.key} href={`/customer/restaurants?cat=${c.key}`} className="group flex flex-col items-center gap-1.5 text-center">
            <FoodImage src={categoryImage(c.key)} alt="" icon={c.icon} className="h-16 w-16 sm:h-20 sm:w-20" rounded="rounded-2xl" iconSize={26} />
            <span className="text-xs font-medium group-hover:text-red">{c.label}</span>
          </Link>
        ))}
        <Link href="/customer/restaurants" className="group flex flex-col items-center gap-1.5 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-soft text-red sm:h-20 sm:w-20">
            <MoreHorizontal size={26} aria-hidden />
          </span>
          <span className="text-xs font-medium group-hover:text-red">More</span>
        </Link>
      </section>

      {/* Popular */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="h2">{selected?.lat ? "Popular near you" : "Popular restaurants"}</h2>
          <Link href="/customer/restaurants" className="text-sm font-semibold text-red">See all</Link>
        </div>
        {restaurants === null ? (
          <div className="flex gap-3" aria-label="Loading">
            {[0, 1].map((i) => <div key={i} className="h-48 w-[168px] animate-pulse rounded-xl bg-mist" />)}
          </div>
        ) : (
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-5 sm:overflow-visible sm:px-0">
            {restaurants.slice(0, 8).map(({ r, d }) => <RestaurantCard key={r.id} r={r} distance={d} fee={fee} />)}
          </div>
        )}
      </section>

      {loaded && !selected && (
        <Link href="/customer/address/new?return=/customer" className="flex items-center gap-3 rounded-2xl bg-red-soft p-4">
          <MapPin className="text-red" aria-hidden />
          <span className="flex-1 text-sm"><b>Add your address</b> to see what&apos;s nearby and get faster checkout.</span>
          <ArrowRight size={18} className="text-red" aria-hidden />
        </Link>
      )}

      <AddressSheet open={sheet} onClose={() => setSheet(false)} returnTo="/customer" />
    </div>
  );
}
