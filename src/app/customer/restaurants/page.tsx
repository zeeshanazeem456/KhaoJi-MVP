"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { CATEGORIES, inCategory } from "@/lib/categories";
import { PageHeader } from "@/components/AppShell";
import { Empty } from "@/components/Empty";
import { RestaurantRow } from "@/components/customer/RestaurantCards";
import { useRestaurants } from "@/hooks/useRestaurants";

function RestaurantsList() {
  const params = useSearchParams();
  const router = useRouter();
  const { restaurants, fee } = useRestaurants();
  const [cat, setCat] = useState<string>(params.get("cat") ?? "all");
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(params.get("focus") === "1");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searching) input.current?.focus();
  }, [searching]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (restaurants ?? []).filter(
      ({ r }) => (cat === "all" || inCategory(r.cuisine, cat)) && `${r.name} ${r.cuisine} ${r.description}`.toLowerCase().includes(term)
    );
  }, [restaurants, cat, q]);

  return (
    <div>
      <PageHeader
        title="Restaurants"
        back="/customer"
        right={
          <button onClick={() => { setSearching(!searching); setQ(""); }} aria-label={searching ? "Close search" : "Search"} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-mist">
            {searching ? <X size={20} aria-hidden /> : <Search size={20} aria-hidden />}
          </button>
        }
      />
      {searching && (
        <div className="relative mb-3">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input ref={input} className="input pl-11" placeholder="Biryani, zinger, karahi…" aria-label="Search restaurants" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      )}

      <div role="group" aria-label="Filter" className="no-scrollbar -mx-4 mb-2 flex gap-2 overflow-x-auto px-4 pb-1">
        {[{ key: "all", label: "All" }, ...CATEGORIES].map((c) => {
          const on = cat === c.key;
          return (
            <button
              key={c.key}
              aria-pressed={on}
              onClick={() => {
                setCat(c.key);
                router.replace(c.key === "all" ? "/customer/restaurants" : `/customer/restaurants?cat=${c.key}`, { scroll: false });
              }}
              className={`min-h-[36px] shrink-0 rounded-full px-4 text-sm font-medium transition ${on ? "bg-red text-white" : "bg-mist text-ink hover:bg-red-soft"}`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      {restaurants === null ? (
        <div className="space-y-3 pt-2" aria-label="Loading">
          {[0, 1, 2].map((i) => <div key={i} className="h-[92px] animate-pulse rounded-xl bg-mist" />)}
        </div>
      ) : shown.length === 0 ? (
        <div className="pt-4"><Empty icon={Search} title="No restaurants found" hint="Try another dish or pick a different category." /></div>
      ) : (
        <ul className="divide-y divide-line sm:grid sm:grid-cols-2 sm:gap-x-8 sm:divide-y-0">
          {shown.map(({ r, d }) => <RestaurantRow key={r.id} r={r} distance={d} fee={fee} />)}
        </ul>
      )}
    </div>
  );
}

export default function RestaurantsPage() {
  return (
    <Suspense>
      <RestaurantsList />
    </Suspense>
  );
}
