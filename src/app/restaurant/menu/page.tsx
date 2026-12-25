"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Star, Trash2, UtensilsCrossed } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { MenuItem } from "@/lib/types";
import { errMsg, pkr } from "@/lib/format";
import { cuisineIcon } from "@/lib/categories";
import { coverOf } from "@/lib/photos";
import { uploadRestaurantImage } from "@/lib/upload";
import { useMyRestaurant } from "@/hooks/useMyRestaurant";
import { useToast } from "@/components/Toast";
import { Empty } from "@/components/Empty";
import { FoodImage } from "@/components/FoodImage";
import { PhotoButton } from "@/components/PhotoButton";
import { RestaurantLogo } from "@/components/RestaurantLogo";

const PinPicker = dynamic(() => import("@/components/Map").then((m) => m.PinPicker), {
  ssr: false,
  loading: () => <div className="h-56 animate-pulse rounded-2xl bg-mist" />,
});

type Draft = { id?: string; name: string; description: string; category: string; price: string };
const EMPTY: Draft = { name: "", description: "", category: "", price: "" };

export default function MenuManagementPage() {
  const toast = useToast();
  const { restaurant, setRestaurant } = useMyRestaurant();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [info, setInfo] = useState({ description: "", est_delivery_mins: 30, min_order: 0, cuisine: "", address: "" });
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);

  const load = useCallback(async () => {
    if (!restaurant) return;
    const { data } = await supabaseBrowser().from("menu_items").select("*").eq("restaurant_id", restaurant.id).order("category").order("name");
    setItems((data as MenuItem[]) ?? []);
  }, [restaurant]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurant?.id]);

  useEffect(() => {
    if (!restaurant) return;
    setInfo({ description: restaurant.description, est_delivery_mins: restaurant.est_delivery_mins, min_order: restaurant.min_order, cuisine: restaurant.cuisine, address: restaurant.address ?? "" });
    setPin(restaurant.lat != null && restaurant.lng != null ? { lat: restaurant.lat, lng: restaurant.lng } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurant?.id]);

  const grouped = useMemo(() => {
    const m = new Map<string, MenuItem[]>();
    items.forEach((i) => m.set(i.category, [...(m.get(i.category) ?? []), i]));
    return [...m.entries()];
  }, [items]);
  const categories = useMemo(() => [...new Set(items.map((i) => i.category))], [items]);

  async function saveItem() {
    if (!restaurant || !draft) return;
    const price = parseInt(draft.price, 10);
    if (!draft.name.trim() || isNaN(price) || price < 0) return toast("Enter a name and a valid price", "error");
    const row = { name: draft.name.trim(), description: draft.description.trim(), category: draft.category.trim() || "Main", price };
    const sb = supabaseBrowser();
    const { error } = draft.id ? await sb.from("menu_items").update(row).eq("id", draft.id) : await sb.from("menu_items").insert({ ...row, restaurant_id: restaurant.id });
    if (error) return toast(errMsg(error), "error");
    toast(draft.id ? "Item updated" : "Item added");
    setDraft(null);
    load();
  }

  async function toggle(item: MenuItem, field: "is_available" | "is_popular") {
    const patch = { [field]: !item[field] };
    const { error } = await supabaseBrowser().from("menu_items").update(patch).eq("id", item.id);
    if (error) return toast(errMsg(error), "error");
    setItems(items.map((i) => (i.id === item.id ? { ...i, ...patch } : i)));
  }

  async function remove(item: MenuItem) {
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return;
    const { error } = await supabaseBrowser().from("menu_items").delete().eq("id", item.id);
    if (error) return toast(errMsg(error), "error");
    setItems(items.filter((i) => i.id !== item.id));
  }

  async function itemPhoto(item: MenuItem, f: File) {
    if (!restaurant) return;
    try {
      const url = await uploadRestaurantImage(restaurant.id, "item", f);
      const { error } = await supabaseBrowser().from("menu_items").update({ image_url: url }).eq("id", item.id);
      if (error) throw error;
      setItems(items.map((i) => (i.id === item.id ? { ...i, image_url: url } : i)));
      toast("Photo added");
    } catch (e) {
      toast(errMsg(e), "error");
    }
  }

  async function brandPhoto(kind: "logo" | "cover", f: File) {
    if (!restaurant) return;
    try {
      const url = await uploadRestaurantImage(restaurant.id, kind, f);
      const patch = kind === "logo" ? { logo_url: url } : { cover_url: url };
      const { error } = await supabaseBrowser().from("restaurants").update(patch).eq("id", restaurant.id);
      if (error) throw error;
      setRestaurant({ ...restaurant, ...patch });
      toast(kind === "logo" ? "Logo updated" : "Cover photo updated");
    } catch (e) {
      toast(errMsg(e), "error");
    }
  }

  async function saveInfo() {
    if (!restaurant) return;
    const patch = { ...info, lat: pin?.lat ?? null, lng: pin?.lng ?? null };
    const { error } = await supabaseBrowser().from("restaurants").update(patch).eq("id", restaurant.id);
    if (error) return toast(errMsg(error), "error");
    setRestaurant({ ...restaurant, ...patch });
    toast("Restaurant details saved");
  }

  if (!restaurant) return <div className="h-40 animate-pulse rounded-3xl bg-mist" aria-label="Loading" />;
  const Icon = cuisineIcon(restaurant.cuisine);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h1 className="h1">Menu</h1>
          <button className="btn-primary" onClick={() => setDraft({ ...EMPTY })}>
            <Plus size={18} aria-hidden /> Add item
          </button>
        </div>

        {draft && (
          <div className="card mb-6 space-y-3 p-5">
            <h2 className="h2">{draft.id ? "Edit item" : "New item"}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="item-name" className="label">Name</label>
                <input id="item-name" className="input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </div>
              <div>
                <label htmlFor="item-price" className="label">Price (Rs)</label>
                <input id="item-price" className="input" inputMode="numeric" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} />
              </div>
              <div>
                <label htmlFor="item-cat" className="label">Category</label>
                <input id="item-cat" className="input" list="cats" placeholder="Biryani, Drinks…" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} />
                <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
              </div>
              <div>
                <label htmlFor="item-desc" className="label">Description</label>
                <input id="item-desc" className="input" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
              </div>
            </div>
            <p className="text-xs text-ink-muted">Save the item, then tap its picture to add a photo, or its star to show it under Popular.</p>
            <div className="flex gap-2">
              <button className="btn-primary" onClick={saveItem}>Save item</button>
              <button className="btn-secondary" onClick={() => setDraft(null)}>Cancel</button>
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <Empty icon={UtensilsCrossed} title="No menu items yet" hint="Add your first dish to start getting orders." />
        ) : (
          grouped.map(([cat, list]) => (
            <section key={cat} className="mb-6">
              <h2 className="mb-2 font-bold">{cat}</h2>
              <ul className="space-y-2">
                {list.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center gap-3 rounded-2xl p-2.5 shadow-card">
                    <PhotoButton label={`Change photo of ${item.name}`} onFile={(f) => itemPhoto(item, f)}>
                      <FoodImage src={item.image_url} alt={item.name} icon={Icon} className="h-16 w-16" iconSize={20} />
                    </PhotoButton>
                    <div className="min-w-[60%] flex-1 sm:min-w-0">
                      <p className={`font-semibold ${item.is_available ? "" : "text-ink-muted line-through"}`}>{item.name}</p>
                      <p className="text-sm text-red tabular-nums">{pkr(item.price)}</p>
                      {item.description && <p className="truncate text-xs text-ink-muted">{item.description}</p>}
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                      <button
                        onClick={() => toggle(item, "is_available")}
                        role="switch"
                        aria-checked={item.is_available}
                        className={`chip min-h-[30px] px-3 ${item.is_available ? "bg-ok-light text-ok" : "bg-mist text-ink-muted"}`}
                      >
                        {item.is_available ? "Available" : "Sold out"}
                      </button>
                      <button aria-label={`Show ${item.name} under Popular`} aria-pressed={item.is_popular} title="Show under Popular" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-mist" onClick={() => toggle(item, "is_popular")}>
                        <Star size={17} className={item.is_popular ? "text-star" : "text-ink-faint"} fill={item.is_popular ? "currentColor" : "none"} aria-hidden />
                      </button>
                      <button aria-label={`Edit ${item.name}`} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-mist" onClick={() => setDraft({ id: item.id, name: item.name, description: item.description, category: item.category, price: String(item.price) })}>
                        <Pencil size={16} aria-hidden />
                      </button>
                      <button aria-label={`Delete ${item.name}`} className="flex h-9 w-9 items-center justify-center rounded-full text-red hover:bg-red-soft" onClick={() => remove(item)}>
                        <Trash2 size={16} aria-hidden />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>

      <aside className="card h-fit space-y-4 p-5">
        <h2 className="h2">Restaurant profile</h2>
        <div className="relative">
          <PhotoButton label="Change cover photo" onFile={(f) => brandPhoto("cover", f)} className="block w-full">
            <FoodImage src={coverOf(restaurant)} alt="Cover photo" icon={Icon} className="h-32 w-full" />
          </PhotoButton>
          <PhotoButton label="Change logo" onFile={(f) => brandPhoto("logo", f)} className="absolute -bottom-6 left-4">
            <RestaurantLogo name={restaurant.name} src={restaurant.logo_url} size={72} />
          </PhotoButton>
        </div>
        <p className="pt-5 text-xs text-ink-muted">Tap the cover or logo to upload. A wide food photo works best for the cover.</p>
        <div>
          <label htmlFor="r-cuisine" className="label">Cuisines</label>
          <input id="r-cuisine" className="input" placeholder="Pakistani, BBQ" value={info.cuisine} onChange={(e) => setInfo({ ...info, cuisine: e.target.value })} />
          <p className="mt-1 text-xs text-ink-muted">Separate with commas. These decide which categories you show up in.</p>
        </div>
        <div>
          <label htmlFor="r-desc" className="label">Description</label>
          <textarea id="r-desc" className="input py-3" rows={2} value={info.description} onChange={(e) => setInfo({ ...info, description: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 items-end gap-3">
          <div>
            <label htmlFor="r-time" className="label">Usual delivery time (min)</label>
            <input id="r-time" className="input" type="number" min={5} value={info.est_delivery_mins} onChange={(e) => setInfo({ ...info, est_delivery_mins: parseInt(e.target.value || "0", 10) })} />
          </div>
          <div>
            <label htmlFor="r-min" className="label">Minimum order (Rs)</label>
            <input id="r-min" className="input" type="number" min={0} value={info.min_order} onChange={(e) => setInfo({ ...info, min_order: Math.max(0, parseInt(e.target.value || "0", 10)) })} />
          </div>
        </div>
        <div>
          <label htmlFor="r-address" className="label">Pickup address</label>
          <input id="r-address" className="input" placeholder="Shop 4, F-10 Markaz, Islamabad" value={info.address} onChange={(e) => setInfo({ ...info, address: e.target.value })} />
        </div>
        <div>
          <span className="label">Location pin</span>
          <PinPicker value={pin} onChange={setPin} kind="restaurant" className="h-56" />
          <p className="mt-1 text-xs text-ink-muted">Riders use this pin for directions, and customers see how far you are.</p>
        </div>
        <button className="btn-primary w-full" onClick={saveInfo}>Save details</button>
      </aside>
    </div>
  );
}
