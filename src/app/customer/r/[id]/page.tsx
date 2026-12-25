"use client";
import dynamic from "next/dynamic";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { ArrowLeft, Clock, MapPin, Minus, Plus, Search, SearchX, Share2, Star, Utensils, X } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { MenuItem, PublicRestaurant, Review } from "@/lib/types";
import { etaRange, pkr, RESTAURANT_SELECT, timeAgo } from "@/lib/format";
import { cuisineIcon, dishIcon, menuSections } from "@/lib/categories";
import { coverOf } from "@/lib/photos";
import { useCached } from "@/hooks/useCached";
import { useFees } from "@/hooks/useFees";
import { useCart } from "@/components/Cart";
import { Empty } from "@/components/Empty";
import { HeartButton } from "@/components/Favourites";
import { FoodImage } from "@/components/FoodImage";
import { RestaurantLogo } from "@/components/RestaurantLogo";
import { Rating, StarRow } from "@/components/Stars";
import { useToast } from "@/components/Toast";
import { CartBar } from "@/components/customer/CartBar";
import { CartPanel } from "@/components/customer/CartPanel";
import { LoadFailed } from "@/components/customer/LoadFailed";
import { Tags } from "@/components/customer/RestaurantCards";
import { cameFrom } from "@/components/customer/ShopShell";

const RouteMap = dynamic(() => import("@/components/Map").then((m) => m.RouteMap), { ssr: false, loading: () => <div className="h-56 animate-pulse rounded-2xl bg-mist" /> });

type PublicReview = Pick<Review, "id" | "restaurant_rating" | "comment" | "reviewer_name" | "created_at">;
const TABS = ["Menu", "Reviews", "Info"] as const;

export default function RestaurantPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { data: fees } = useFees();
  const { cart } = useCart();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Menu");
  const [query, setQuery] = useState<string | null>(null); // null: search is closed

  const { data, failed, reload } = useCached(`restaurant-${id}`, async () => {
    const sb = supabaseBrowser();
    const [r, m] = await Promise.all([
      sb.from("restaurants").select(RESTAURANT_SELECT).eq("id", id).single(),
      sb.from("menu_items").select("id,restaurant_id,name,description,category,price,is_available,is_popular,image_url").eq("restaurant_id", id).order("category").order("name"),
    ]);
    if (r.error || m.error) throw r.error ?? m.error;
    return { rest: r.data as unknown as PublicRestaurant, items: m.data as unknown as MenuItem[] };
  });

  if (!data) {
    return failed ? (
      <div className="site py-10"><LoadFailed onRetry={reload} /></div>
    ) : (
      <div role="status" aria-label="Loading restaurant" className="h-[300px] animate-pulse bg-mist" />
    );
  }
  const { rest, items } = data;

  // Back to the list they came from. Coming from the cart, that would only lead back to the cart.
  function goBack() {
    if (/^\/$|^\/customer\/(restaurants|offers|orders|account)/.test(cameFrom() ?? "")) router.back();
    else router.push("/customer/restaurants");
  }

  async function share() {
    const link = { title: rest.name, text: `Order from ${rest.name} on KhaoJi`, url: window.location.href };
    try {
      if (navigator.share) await navigator.share(link);
      else {
        await navigator.clipboard.writeText(link.url);
        toast("Link copied");
      }
    } catch {} // the person closed the share menu
  }

  const details = [
    etaRange(rest.est_delivery_mins),
    fees && `${pkr(fees.delivery_fee)} delivery`,
    rest.min_order > 0 && `Min. order ${pkr(rest.min_order)}`,
  ].filter(Boolean);

  return (
    <div>
      {/* Cover */}
      <div className="relative h-[304px] md:h-[264px]">
        <FoodImage src={coverOf(rest)} alt="" icon={cuisineIcon(rest.cuisine)} className="h-full w-full" rounded="" iconSize={64} eager />
        <div aria-hidden className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink/45 to-transparent md:hidden" />
        <div className="absolute inset-x-4 top-[max(16px,env(safe-area-inset-top))] flex items-center gap-3 md:hidden">
          <button onClick={goBack} aria-label="Go back" className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-red shadow-card">
            <ArrowLeft size={22} aria-hidden />
          </button>
          <button onClick={() => { setTab("Menu"); setQuery(query === null ? "" : null); }} aria-label="Search this menu" className="ml-auto flex h-11 w-11 items-center justify-center text-white drop-shadow">
            <Search size={26} aria-hidden />
          </button>
          <HeartButton id={rest.id} name={rest.name} look="round" />
        </div>
      </div>

      <div className="relative -mt-7 flow-root rounded-t-[28px] bg-white md:-mt-11 md:rounded-t-[44px]">
        <div className="site lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10">
          <div className="min-w-0">
            {/* Who they are */}
            <div className="md:flex md:gap-7">
              <div className="-mt-[82px] w-fit rounded-full shadow-card md:-mt-[58px] md:h-fit md:shrink-0">
                <RestaurantLogo name={rest.name} src={rest.logo_url} size={116} className="md:hidden" />
                <RestaurantLogo name={rest.name} src={rest.logo_url} size={148} className="!hidden md:!flex" />
              </div>
              <div className="mt-2.5 min-w-0 flex-1 space-y-1.5 md:mt-6">
                <div className="flex flex-col gap-1 md:flex-row md:flex-wrap md:items-center md:gap-x-5">
                  <h1 className="text-[27px] font-bold leading-tight md:text-[36px]">{rest.name}</h1>
                  <button onClick={() => setTab("Reviews")} className="w-fit"><Rating avg={rest.rating_avg} count={rest.rating_count} reviews className="md:text-base" /></button>
                  <div className="ml-auto hidden gap-3 md:flex lg:hidden">
                    <HeartButton id={rest.id} name={rest.name} look="soft" />
                    <button onClick={share} aria-label="Share" className="flex h-11 w-11 items-center justify-center rounded-full bg-mist text-red hover:bg-red-soft"><Share2 size={19} aria-hidden /></button>
                  </div>
                </div>
                <p className="flex items-center gap-2 text-sm text-ink-muted md:text-[15px]"><Utensils size={15} className="shrink-0" aria-hidden /><span className="truncate"><Tags cuisine={rest.cuisine} /></span></p>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-muted md:text-[15px]">
                  <Clock size={15} className="shrink-0" aria-hidden />
                  {details.map((d, i) => <span key={String(d)}>{i > 0 && <span aria-hidden className="mr-2 text-line">|</span>}{d}</span>)}
                  {!rest.is_open && <span className="chip bg-ink text-white">Closed now</span>}
                </p>
              </div>
            </div>

            <div role="tablist" aria-label="Restaurant" className="-mx-4 mt-5 flex border-b border-line md:mx-0 md:mt-6">
              {TABS.map((t) => (
                <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`relative flex-1 py-3.5 text-[15px] md:flex-none md:px-12 md:text-base ${tab === t ? "font-bold text-red" : "font-medium text-ink-muted hover:text-ink"}`}>
                  {t}
                  {tab === t && <span aria-hidden className="absolute inset-x-0 -bottom-px h-[3px] rounded-full bg-red" />}
                </button>
              ))}
            </div>

            {tab === "Menu" && <Menu rest={rest} items={items} query={query} setQuery={setQuery} />}
            {tab === "Reviews" && <Reviews rest={rest} />}
            {tab === "Info" && (
              <div className="space-y-4 py-6">
                {rest.description && <p>{rest.description}</p>}
                <p className="flex items-start gap-2"><MapPin size={20} className="mt-0.5 shrink-0 text-red" aria-hidden />{rest.address || "Address not added yet"}</p>
                {rest.lat != null && rest.lng != null && <RouteMap className="h-64" points={[{ lat: rest.lat, lng: rest.lng, kind: "restaurant", label: rest.name }]} />}
              </div>
            )}
          </div>

          {/* Desktop basket */}
          <aside className="hidden pt-6 lg:block">
            <div className="mb-5 flex justify-end gap-3">
              <HeartButton id={rest.id} name={rest.name} look="soft" />
              <button onClick={share} aria-label="Share" className="flex h-11 w-11 items-center justify-center rounded-full bg-mist text-red transition hover:bg-red-soft"><Share2 size={19} aria-hidden /></button>
            </div>
            <div className="sticky top-[96px] max-h-[calc(100dvh-116px)] overflow-y-auto rounded-3xl bg-white p-6 shadow-card">
              <h2 className="border-b border-line pb-4 text-xl font-bold">Your Order</h2>
              {cart && cart.restaurant_id !== id && <p className="mt-3 rounded-xl bg-mist px-3 py-2 text-xs text-ink-muted">This order is from {cart.restaurant_name}. Adding a dish here starts a new one.</p>}
              <CartPanel side />
            </div>
          </aside>
        </div>
      </div>
      {cart?.restaurant_id === id && <CartBar />}
    </div>
  );
}

function Menu({ rest, items, query, setQuery }: { rest: PublicRestaurant; items: MenuItem[]; query: string | null; setQuery: (q: string | null) => void }) {
  const [active, setActive] = useState<string | null>(null);
  const sections = useRef<Record<string, HTMLElement | null>>({});
  const term = (query ?? "").trim().toLowerCase();

  const groups = useMemo(() => menuSections(items.filter((i) => `${i.name} ${i.description} ${i.category}`.toLowerCase().includes(term))), [items, term]);
  const current = active && groups.some(([c]) => c === active) ? active : groups[0]?.[0];

  if (items.length === 0) return <div className="py-6"><Empty icon={Utensils} title="No dishes yet" hint="This restaurant hasn't added its menu." /></div>;

  return (
    <div className="-mx-4 flex md:mx-0 md:gap-7 md:pt-6">
      <nav aria-label="Menu sections" className="w-[100px] shrink-0 bg-[#FAF9F8] md:sticky md:top-[96px] md:w-[176px] md:self-start md:rounded-2xl md:py-2">
        <ul className="sticky top-0 max-h-dvh overflow-y-auto md:static">
          {groups.map(([cat]) => {
            const on = cat === current;
            return (
              <li key={cat}>
                <button
                  aria-current={on}
                  onClick={() => {
                    setActive(cat);
                    sections.current[cat]?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className={`w-full break-words border-l-[3px] px-3 py-4 text-left text-sm leading-tight transition md:px-6 md:py-3.5 md:text-[15px] ${on ? "border-red bg-red-light font-semibold text-red" : "border-transparent text-ink-muted hover:text-ink"}`}
                >
                  {cat}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="min-w-0 flex-1 px-4 pb-10 pt-4 md:p-0 md:pb-10">
        {query !== null && (
          <div className="relative mb-4">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden />
            <input autoFocus aria-label="Search this menu" placeholder="Search this menu" className="input pl-10 pr-10" value={query} onChange={(e) => setQuery(e.target.value)} />
            <button aria-label="Close search" onClick={() => setQuery(null)} className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-ink-muted"><X size={18} aria-hidden /></button>
          </div>
        )}
        {groups.length === 0 && <Empty icon={SearchX} title="Nothing matches" hint="Try another dish." />}
        <div className="space-y-7">
          {groups.map(([cat, list]) => (
            <section key={cat} ref={(el) => { sections.current[cat] = el; }} className="scroll-mt-4 md:scroll-mt-[96px]">
              <h2 className="mb-3 border-b border-line pb-3 text-lg font-bold md:border-0 md:pb-0 md:text-2xl">{cat}</h2>
              <ul className="space-y-5 md:space-y-0 md:divide-y md:divide-line md:rounded-3xl md:border md:border-line md:px-5">
                {list.map((item) => <Dish key={item.id} item={item} rest={rest} />)}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

function Dish({ item, rest }: { item: MenuItem; rest: PublicRestaurant }) {
  const { cart, add, setQty } = useCart();
  const toast = useToast();
  const qty = (cart?.restaurant_id === rest.id && cart.lines.find((l) => l.menu_item_id === item.id)?.qty) || 0;

  function addOne() {
    if (cart && cart.restaurant_id !== rest.id) toast(`Started a new cart for ${rest.name}`, "info");
    add({ id: rest.id, name: rest.name, min_order: rest.min_order }, { menu_item_id: item.id, name: item.name, price: item.price, image_url: item.image_url });
  }

  const square = "flex h-9 w-9 items-center justify-center rounded-[10px] transition active:scale-95 md:h-11 md:w-11";
  return (
    <li className={`flex gap-3 md:items-center md:gap-7 md:py-5 ${item.is_available ? "" : "opacity-55"}`}>
      <FoodImage src={item.image_url} alt="" icon={dishIcon(item.name, rest.cuisine)} className="h-[84px] w-[84px] shrink-0 md:h-[112px] md:w-[122px]" rounded="rounded-2xl" />
      <div className="flex min-w-0 flex-1 flex-col md:flex-row md:items-center md:gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-semibold leading-snug md:text-[17px]">{item.name}</h3>
          {item.description && <p className="mt-0.5 line-clamp-3 text-[13px] leading-snug text-ink-muted md:text-sm">{item.description}</p>}
          <p className="mt-1.5 hidden font-bold text-red tabular-nums md:block">{pkr(item.price)}</p>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-1 gap-y-2 md:contents">
          <span className="whitespace-nowrap font-bold text-red tabular-nums md:hidden">{pkr(item.price)}</span>
          {!item.is_available ? (
            <span className="chip bg-mist text-ink-muted">Sold out</span>
          ) : qty > 0 ? (
            <span className="ml-auto flex items-center md:gap-1">
              <button aria-label={`One less ${item.name}`} onClick={() => setQty(item.id, qty - 1)} className={`${square} !w-8 border border-red text-red md:!w-11`}><Minus size={17} aria-hidden /></button>
              <span aria-live="polite" className="w-6 text-center font-semibold tabular-nums md:w-7">{qty}</span>
              <button aria-label={`One more ${item.name}`} onClick={addOne} className={`${square} bg-red text-white hover:bg-red-dark`}><Plus size={20} aria-hidden /></button>
            </span>
          ) : (
            <button aria-label={`Add ${item.name}`} disabled={!rest.is_open} onClick={addOne} className={`${square} ml-auto bg-red text-white hover:bg-red-dark disabled:opacity-40`}><Plus size={21} strokeWidth={2.4} aria-hidden /></button>
          )}
        </div>
      </div>
    </li>
  );
}

function Reviews({ rest }: { rest: PublicRestaurant }) {
  const { data: reviews, failed, reload } = useCached(`reviews-${rest.id}`, async () => {
    const { data, error } = await supabaseBrowser().from("reviews").select("id,restaurant_rating,comment,reviewer_name,created_at").eq("restaurant_id", rest.id).order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    return data as PublicReview[];
  });
  if (!reviews) return <div className="py-6">{failed ? <LoadFailed onRetry={reload} /> : <div className="h-24 animate-pulse rounded-2xl bg-mist" />}</div>;
  if (reviews.length === 0) return <div className="py-6"><Empty icon={Star} title="No reviews yet" hint="Reviews appear here after customers rate their delivered orders." /></div>;
  return (
    <div className="py-6">
      <div className="mb-3 flex items-center gap-4 rounded-2xl bg-mist p-4">
        <p className="text-4xl font-bold">{Number(rest.rating_avg).toFixed(1)}</p>
        <div className="space-y-1">
          <StarRow value={rest.rating_avg} size={16} />
          <p className="text-sm text-ink-muted">{rest.rating_count} rating{rest.rating_count === 1 ? "" : "s"} from delivered orders</p>
        </div>
      </div>
      <ul className="divide-y divide-line">
        {reviews.map((rv) => (
          <li key={rv.id} className="space-y-1.5 py-4">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{rv.reviewer_name || "Customer"}</p>
              <span className="text-xs text-ink-faint">{timeAgo(rv.created_at)}</span>
            </div>
            <StarRow value={rv.restaurant_rating} />
            {rv.comment && <p className="text-sm">{rv.comment}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
