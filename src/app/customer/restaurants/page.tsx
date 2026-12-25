"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { CATEGORIES, inCategory } from "@/lib/categories";
import { useFavourites } from "@/components/Favourites";
import { Empty } from "@/components/Empty";
import { CartBar } from "@/components/customer/CartBar";
import { LoadFailed } from "@/components/customer/LoadFailed";
import { Page } from "@/components/customer/Page";
import { RestaurantCard, RestaurantRow } from "@/components/customer/RestaurantCards";
import { useRestaurants } from "@/hooks/useRestaurants";

/** Restaurant id → a dish on its menu that matches the search. */
function useDishSearch(term: string) {
  const [hits, setHits] = useState<Record<string, string>>({});
  useEffect(() => {
    if (term.length < 2) return setHits({});
    let stale = false;
    const t = setTimeout(async () => {
      const like = `%${term.replace(/[%_\\]/g, "\\$&")}%`;
      const { data } = await supabaseBrowser().from("menu_items").select("restaurant_id,name").ilike("name", like).eq("is_available", true).limit(200);
      if (stale) return;
      const found: Record<string, string> = {};
      (data as { restaurant_id: string; name: string }[] | null)?.forEach((d) => (found[d.restaurant_id] ??= d.name));
      setHits(found);
    }, 250);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [term]);
  return hits;
}

function RestaurantsList() {
  const params = useSearchParams();
  const router = useRouter();
  const { restaurants, failed, reload } = useRestaurants();
  const { ids: favourites } = useFavourites();
  const cat = params.get("cat") ?? "all";
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const term = q.trim().toLowerCase();
  const dishes = useDishSearch(term);

  const wanted = params.get("search") === "1";
  useEffect(() => {
    if (wanted) setSearching(true);
  }, [wanted]);
  useEffect(() => {
    if (searching) input.current?.focus();
  }, [searching]);

  const shown = (restaurants ?? []).filter(
    (r) =>
      (cat === "all" || (cat === "favourites" ? favourites.includes(r.id) : inCategory(r.cuisine, cat))) &&
      (!term || `${r.name} ${r.cuisine} ${r.description}`.toLowerCase().includes(term) || r.id in dishes)
  );
  const chips = [{ key: "all", label: "All" }, ...(favourites.length || cat === "favourites" ? [{ key: "favourites", label: "Favourites" }] : []), ...CATEGORIES];

  return (
    <Page
      title="Restaurants"
      back="/"
      right={
        <button
          onClick={() => {
            setSearching(!searching);
            setQ("");
          }}
          aria-label={searching ? "Close search" : "Search"}
          className="icon-btn"
        >
          {searching ? <X size={22} aria-hidden /> : <Search size={22} aria-hidden />}
        </button>
      }
    >
      {searching && (
        <div className="relative mb-4 md:max-w-xl">
          <Search size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2" aria-hidden />
          <input ref={input} className="input pl-12" placeholder="Search restaurants, cuisines or dishes..." aria-label="Search restaurants, cuisines or dishes" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      )}

      <div role="group" aria-label="Filter by category" className="no-scrollbar -mx-4 mb-1.5 flex gap-2.5 overflow-x-auto px-4 pb-2 md:mb-6">
        {chips.map((c) => {
          const on = cat === c.key;
          return (
            <button
              key={c.key}
              aria-pressed={on}
              onClick={() => router.replace(c.key === "all" ? "/customer/restaurants" : `/customer/restaurants?cat=${c.key}`, { scroll: false })}
              className={`min-h-[42px] shrink-0 rounded-xl px-4 text-[15px] transition ${on ? "bg-red font-semibold text-white" : "bg-mist font-medium text-ink hover:bg-red-soft"}`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      {failed && !restaurants ? (
        <LoadFailed onRetry={reload} />
      ) : restaurants === null ? (
        <div className="grid gap-4 pt-2 md:grid-cols-3 lg:grid-cols-4" role="status" aria-label="Loading restaurants">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-[116px] animate-pulse rounded-2xl bg-mist md:h-[280px]" />)}
        </div>
      ) : shown.length === 0 ? (
        <div className="pt-3">
          {cat === "favourites" && !term ? (
            <Empty icon={Search} title="No favourites yet" hint="Tap the heart on a restaurant to keep it here." />
          ) : (
            <Empty icon={Search} title="No restaurants found" hint="Try another dish or pick a different category." />
          )}
        </div>
      ) : (
        <>
          <ul className="divide-y divide-line md:hidden">
            {shown.map((r) => <RestaurantRow key={r.id} r={r} dish={dishes[r.id]} />)}
          </ul>
          <div className="hidden gap-6 md:grid md:grid-cols-3 lg:grid-cols-4">
            {shown.map((r) => <RestaurantCard key={r.id} r={r} />)}
          </div>
        </>
      )}
      <CartBar />
    </Page>
  );
}

export default function RestaurantsPage() {
  return (
    <Suspense>
      <RestaurantsList />
    </Suspense>
  );
}
