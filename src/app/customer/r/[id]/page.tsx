"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Clock, MapPin, Minus, Plus, ShoppingBag, Star, Bike } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { MenuItem, Restaurant, Review } from "@/lib/types";
import { pkr, timeAgo } from "@/lib/format";
import { cuisineIcon, cuisineTags } from "@/lib/categories";
import { useCart } from "@/components/Cart";
import { useToast } from "@/components/Toast";
import { FoodImage } from "@/components/FoodImage";
import { Rating } from "@/components/Stars";
import { Empty } from "@/components/Empty";
import { CartPanel } from "@/components/customer/CartPanel";
import { RouteMap } from "@/components/Map";
import { useSettings } from "@/hooks/useSettings";

type Tab = "menu" | "reviews" | "info";

export default function RestaurantPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [rest, setRest] = useState<Restaurant | null>(null);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [tab, setTab] = useState<Tab>("menu");
  const [activeCat, setActiveCat] = useState<string>("");
  const { cart, add, setQty, count, subtotal } = useCart();
  const { settings } = useSettings();
  const toast = useToast();
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    const sb = supabaseBrowser();
    sb.from("restaurants").select("*").eq("id", id).single().then(({ data }) => setRest(data as Restaurant));
    sb.from("menu_items").select("*").eq("restaurant_id", id).order("category").order("name").then(({ data }) => setItems((data as MenuItem[]) ?? []));
    sb.from("reviews").select("*").eq("restaurant_id", id).order("created_at", { ascending: false }).limit(50).then(({ data }) => setReviews((data as Review[]) ?? []));
  }, [id]);

  const byCategory = useMemo(() => {
    const m = new Map<string, MenuItem[]>();
    items.forEach((i) => m.set(i.category, [...(m.get(i.category) ?? []), i]));
    return [...m.entries()];
  }, [items]);

  useEffect(() => {
    if (byCategory.length && !activeCat) setActiveCat(byCategory[0][0]);
  }, [byCategory, activeCat]);

  const qtyOf = (itemId: string) => (cart?.restaurant_id === id ? cart.lines.find((l) => l.menu_item_id === itemId)?.qty ?? 0 : 0);

  if (!rest) return <div className="h-64 animate-pulse rounded-3xl bg-mist" aria-label="Loading restaurant" />;
  const Icon = cuisineIcon(rest.cuisine);
  const fee = settings?.delivery_fee;

  function jump(cat: string) {
    setActiveCat(cat);
    sectionRefs.current[cat]?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="pb-24 sm:pb-0">
      {/* Cover */}
      <div className="relative -mx-4 -mt-4 sm:mx-0 sm:mt-0">
        <FoodImage src={rest.cover_url} alt={rest.name} icon={Icon} className="h-52 w-full sm:h-64" rounded="sm:rounded-3xl" iconSize={56} />
        <button onClick={() => router.back()} aria-label="Go back" className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-red shadow-card">
          <ArrowLeft size={20} aria-hidden />
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          {/* Identity */}
          <div className="relative -mt-10 flex items-end gap-4 px-1 sm:-mt-12 sm:px-6">
            <FoodImage src={rest.logo_url} alt={`${rest.name} logo`} icon={Icon} className="h-20 w-20 border-4 border-white shadow-card sm:h-24 sm:w-24" rounded="rounded-full" iconSize={30} />
          </div>
          <div className="mt-3 sm:px-6">
            <h1 className="text-[22px] font-bold sm:text-3xl">{rest.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
              <Rating avg={rest.rating_avg} count={rest.rating_count} />
              <span>{cuisineTags(rest.cuisine).join(" · ")}</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
              <span className="flex items-center gap-1"><Clock size={14} aria-hidden />{rest.est_delivery_mins} min</span>
              {fee != null && <span className="flex items-center gap-1"><Bike size={14} aria-hidden />Rs {fee} delivery</span>}
              {!rest.is_open && <span className="chip bg-ink text-white">Closed now</span>}
            </div>
          </div>

          {/* Tabs */}
          <div role="tablist" className="mt-5 flex border-b border-line sm:px-6">
            {(["menu", "reviews", "info"] as Tab[]).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`relative px-5 py-3 text-sm font-semibold capitalize ${tab === t ? "text-red" : "text-ink-muted hover:text-ink"}`}
              >
                {t}
                {t === "reviews" && rest.rating_count > 0 && <span className="ml-1 text-ink-faint">({rest.rating_count})</span>}
                {tab === t && <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-red" />}
              </button>
            ))}
          </div>

          {tab === "menu" && (
            <div className="mt-4 flex gap-4 sm:px-2">
              {/* Category rail */}
              <nav aria-label="Menu sections" className="sticky top-4 h-fit w-[84px] shrink-0 sm:top-20 sm:w-36">
                <ul className="space-y-0.5">
                  {byCategory.map(([cat]) => (
                    <li key={cat}>
                      <button
                        onClick={() => jump(cat)}
                        className={`w-full rounded-r-lg border-l-[3px] px-2.5 py-2.5 text-left text-xs font-medium sm:text-sm ${
                          activeCat === cat ? "border-red bg-red-soft text-red" : "border-transparent text-ink-muted hover:text-ink"
                        }`}
                      >
                        {cat}
                      </button>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="min-w-0 flex-1 space-y-6">
                {byCategory.map(([cat, list]) => (
                  <section key={cat} ref={(el) => { sectionRefs.current[cat] = el; }} className="scroll-mt-24">
                    <h2 className="mb-2 text-base font-bold">{cat}</h2>
                    <ul className="space-y-3">
                      {list.map((item) => {
                        const qty = qtyOf(item.id);
                        const canAdd = rest.is_open && item.is_available;
                        return (
                          <li key={item.id} className={`flex gap-3 rounded-2xl p-2 shadow-card ${item.is_available ? "" : "opacity-50"}`}>
                            <FoodImage src={item.image_url} alt={item.name} icon={Icon} className="h-[84px] w-[84px] shrink-0" iconSize={24} />
                            <div className="flex min-w-0 flex-1 flex-col">
                              <p className="text-sm font-semibold">{item.name}</p>
                              {item.description && <p className="line-clamp-2 text-xs text-ink-muted">{item.description}</p>}
                              <div className="mt-auto flex items-end justify-between pt-1">
                                <span className="font-semibold text-red tabular-nums">{pkr(item.price)}</span>
                                {!item.is_available ? (
                                  <span className="chip bg-mist text-ink-muted">Sold out</span>
                                ) : qty > 0 ? (
                                  <span className="flex items-center gap-1.5">
                                    <button aria-label={`Remove one ${item.name}`} onClick={() => setQty(item.id, qty - 1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-red text-red">
                                      <Minus size={15} aria-hidden />
                                    </button>
                                    <span className="w-5 text-center text-sm font-semibold tabular-nums">{qty}</span>
                                    <button aria-label={`Add one more ${item.name}`} onClick={() => setQty(item.id, qty + 1)} className="flex h-8 w-8 items-center justify-center rounded-lg bg-red text-white">
                                      <Plus size={15} aria-hidden />
                                    </button>
                                  </span>
                                ) : (
                                  <button
                                    aria-label={`Add ${item.name}`}
                                    disabled={!canAdd}
                                    onClick={() => {
                                      if (cart && cart.restaurant_id !== id) toast(`Started a new cart for ${rest.name}`, "info");
                                      add({ id: rest.id, name: rest.name }, { menu_item_id: item.id, name: item.name, price: item.price, image_url: item.image_url });
                                    }}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-red text-white transition hover:bg-red-dark disabled:opacity-40"
                                  >
                                    <Plus size={17} aria-hidden />
                                  </button>
                                )}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </div>
            </div>
          )}

          {tab === "reviews" && (
            <div className="mt-5 sm:px-6">
              {reviews === null ? (
                <div className="h-24 animate-pulse rounded-2xl bg-mist" />
              ) : reviews.length === 0 ? (
                <Empty icon={Star} title="No reviews yet" hint="Reviews appear here after customers rate their delivered orders." />
              ) : (
                <>
                  <div className="mb-5 flex items-center gap-4 rounded-2xl bg-mist p-4">
                    <p className="text-4xl font-bold">{Number(rest.rating_avg).toFixed(1)}</p>
                    <div>
                      <p className="flex">{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={16} className={n <= Math.round(rest.rating_avg) ? "fill-star text-star" : "text-line"} aria-hidden />)}</p>
                      <p className="text-sm text-ink-muted">{rest.rating_count} rating{rest.rating_count === 1 ? "" : "s"} from delivered orders</p>
                    </div>
                  </div>
                  <ul className="divide-y divide-line">
                    {reviews.map((rv) => (
                      <li key={rv.id} className="py-4">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold">{rv.reviewer_name || "Customer"}</p>
                          <span className="text-xs text-ink-faint">{timeAgo(rv.created_at)}</span>
                        </div>
                        <p className="mt-0.5 flex" aria-label={`${rv.restaurant_rating} out of 5`}>
                          {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} className={n <= rv.restaurant_rating ? "fill-star text-star" : "text-line"} aria-hidden />)}
                        </p>
                        {rv.comment && <p className="mt-1.5 text-sm">{rv.comment}</p>}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}

          {tab === "info" && (
            <div className="mt-5 space-y-4 sm:px-6">
              <p className="text-sm">{rest.description}</p>
              <p className="flex items-start gap-2 text-sm"><MapPin size={18} className="mt-0.5 shrink-0 text-red" aria-hidden />{rest.address || "Address not added yet"}</p>
              {rest.lat != null && rest.lng != null && <RouteMap className="h-56" points={[{ lat: rest.lat, lng: rest.lng, kind: "restaurant", label: rest.name }]} />}
            </div>
          )}
        </div>

        {/* Desktop cart */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl p-5 shadow-card">
            <h2 className="h2 mb-1">Your order</h2>
            {cart && cart.restaurant_id !== id && cart.lines.length > 0 && (
              <p className="text-xs text-ink-muted">From {cart.restaurant_name}. Adding here starts a new cart.</p>
            )}
            <CartPanel compact />
          </div>
        </aside>
      </div>

      {/* Mobile cart bar */}
      {count > 0 && cart?.restaurant_id === id && (
        <div className="fixed inset-x-0 bottom-[68px] z-20 px-4 lg:hidden">
          <Link href="/customer/cart" className="mx-auto flex min-h-[54px] max-w-xl items-center gap-3 rounded-2xl bg-red px-4 text-white shadow-lift">
            <span className="flex h-8 min-w-[32px] items-center justify-center rounded-lg bg-white/20 px-2 text-sm font-bold tabular-nums">{count}</span>
            <span className="flex-1 font-semibold">View cart</span>
            <span className="flex items-center gap-1.5 font-bold tabular-nums"><ShoppingBag size={18} aria-hidden />{pkr(subtotal)}</span>
          </Link>
        </div>
      )}
    </div>
  );
}
