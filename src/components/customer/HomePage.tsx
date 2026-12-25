"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Bell, ChevronDown, MapPin, Search } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useAddresses } from "@/components/Addresses";
import { Logo } from "@/components/Logo";
import { useRestaurants } from "@/hooks/useRestaurants";
import { AddressSheet } from "./AddressSheet";
import { CartBar } from "./CartBar";
import { Categories } from "./Categories";
import { HeroSlides } from "./HeroSlides";
import { LoadFailed } from "./LoadFailed";
import { RestaurantCard } from "./RestaurantCards";
import { Splash } from "./Splash";
import { useViewer } from "./Viewer";

const ACTIVE = ["placed", "accepted", "preparing", "ready", "picked_up"];

export function HomePage() {
  const viewer = useViewer();
  const { label } = useAddresses();
  const { restaurants, failed, reload } = useRestaurants();
  const [sheet, setSheet] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!viewer) return;
    supabaseBrowser()
      .from("orders")
      .select("id", { count: "exact", head: true })
      .in("status", ACTIVE)
      .then(({ count }) => setActive(count ?? 0));
  }, [viewer]);

  return (
    <>
      <Splash />

      {/* Phone: logo, address and search */}
      <div className="site space-y-4 pt-[max(14px,env(safe-area-inset-top))] md:hidden">
        <div className="flex items-center justify-between">
          <Logo size={46} />
          <Link href="/customer/orders" aria-label={active ? `${active} order in progress` : "My orders"} className="relative flex h-11 w-11 items-center justify-center rounded-full text-red hover:bg-red-soft">
            <Bell size={24} fill="currentColor" strokeWidth={1.6} aria-hidden />
            {active > 0 && <span className="absolute right-1.5 top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-ink px-0.5 text-[10px] font-bold text-white">{active}</span>}
          </Link>
        </div>
        <button onClick={() => setSheet(true)} className="flex w-full items-center gap-3 text-left">
          <MapPin size={30} className="shrink-0 text-red" fill="currentColor" stroke="white" strokeWidth={1.6} aria-hidden />
          <span className="min-w-0">
            <span className="block text-[13px] leading-tight text-ink-muted">Deliver to</span>
            <span className="flex items-center gap-1.5 text-[17px] font-bold leading-snug">
              <span className="truncate">{label ?? "Islamabad"}</span>
              <ChevronDown size={19} className="shrink-0 text-red" aria-hidden />
            </span>
          </span>
        </button>
        <Link href="/customer/restaurants?search=1" className="flex min-h-[50px] items-center gap-3 rounded-2xl bg-mist px-4 text-[15px] text-ink-faint">
          <Search size={20} className="text-ink" aria-hidden /> Search restaurants, cuisines or dishes...
        </Link>
        <HeroSlides />
      </div>

      <DesktopHero onPickAddress={() => setSheet(true)} />

      <div className="site relative space-y-7 pt-6 md:-mt-[76px] md:space-y-12 md:pt-0">
        <Categories />

        <section aria-labelledby="popular">
          <div className="mb-3.5 flex items-end justify-between md:mb-6">
            <div>
              <h2 id="popular" className="text-xl font-bold md:text-[32px] md:leading-tight">
                <span className="md:hidden">Popular Near You</span>
                <span className="hidden md:inline">Popular Restaurants</span>
              </h2>
              <p className="mt-1 hidden text-ink-muted md:block">Great food from top restaurants near you</p>
            </div>
            <Link href="/customer/restaurants" className="flex items-center gap-2 text-[15px] font-semibold text-red hover:underline md:text-base">
              <span className="md:hidden">See all</span>
              <span className="hidden md:inline">View all</span>
              <ArrowRight size={20} className="hidden md:block" aria-hidden />
            </Link>
          </div>
          {failed && !restaurants ? (
            <LoadFailed onRetry={reload} />
          ) : (
            <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 lg:grid-cols-4">
              {restaurants === null
                ? [0, 1, 2, 3].map((i) => <div key={i} aria-hidden className="h-[190px] w-[172px] shrink-0 animate-pulse rounded-2xl bg-mist md:h-[280px] md:w-auto" />)
                : restaurants.slice(0, 8).map((r) => <RestaurantCard key={r.id} r={r} className="w-[172px] shrink-0 md:w-auto" />)}
            </div>
          )}
        </section>
      </div>

      <AddressSheet open={sheet} onClose={() => setSheet(false)} returnTo="/" />
      <CartBar raised />
    </>
  );
}

/** The big banner on desktop, with the address box from the design. */
function DesktopHero({ onPickAddress }: { onPickAddress: () => void }) {
  const router = useRouter();
  const { selected, draft, setDraft } = useAddresses();
  const [text, setText] = useState("");
  useEffect(() => setText(draft), [draft]);

  const box = "min-w-0 flex-1 truncate bg-transparent text-left text-[17px] outline-none placeholder:text-ink-muted";
  return (
    <section className="relative hidden overflow-hidden bg-[#F8F6F4] md:block">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/hero.webp" alt="" className="absolute inset-y-0 right-0 h-full w-full translate-x-[24%] object-cover object-right lg:translate-x-[13%] xl:translate-x-0" />
      <div aria-hidden className="absolute inset-y-0 left-0 w-3/5 bg-gradient-to-r from-[#F8F6F4] via-[#F8F6F4]/60 to-transparent" />
      <div className="site relative flex min-h-[540px] flex-col justify-center pb-[120px] pt-10 xl:min-h-[590px]">
        <p className="text-2xl font-semibold leading-snug text-red lg:text-[28px]">
          Your Favourite Food,
          <br />
          Delivered Fresh.
        </p>
        <h1 className="mt-3 text-[72px] font-bold leading-[1] tracking-[-.02em] lg:text-[84px] xl:text-[96px]">
          Mangwao
          <br />
          <span className="text-red">Te Khao!</span>
        </h1>
        <p className="mt-5 text-lg text-ink lg:text-[21px] lg:leading-snug">
          Explore the best restaurants in
          <br />
          Islamabad and Rawalpindi.
        </p>
        <form
          className="mt-7 flex h-[70px] w-full max-w-[590px] items-center gap-3 rounded-full bg-white pl-6 pr-2.5 shadow-card"
          onSubmit={(e) => {
            e.preventDefault();
            if (!selected) setDraft(text.trim());
            router.push("/customer/restaurants");
          }}
        >
          <MapPin size={27} className="shrink-0 text-red" fill="currentColor" stroke="white" aria-hidden />
          {selected ? (
            <button type="button" onClick={onPickAddress} className={box}>{selected.address}</button>
          ) : (
            <input aria-label="Delivery address" autoComplete="street-address" className={box} placeholder="Enter your delivery address" value={text} onChange={(e) => setText(e.target.value)} />
          )}
          <button type="submit" className="btn-primary min-h-[52px] rounded-full px-9 text-lg lg:px-12">Search</button>
        </form>
      </div>
    </section>
  );
}
