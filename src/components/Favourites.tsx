"use client";
import { createContext, useContext, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg } from "@/lib/format";
import { useCached } from "@/hooks/useCached";
import { useToast } from "./Toast";
import { useViewer } from "./customer/Viewer";

type Ctx = { ids: string[]; toggle: (restaurantId: string, name: string) => void };
const FavouritesCtx = createContext<Ctx>({ ids: [], toggle: () => {} });
export const useFavourites = () => useContext(FavouritesCtx);

/** Restaurants the customer has saved with the heart. */
export function FavouritesProvider({ children }: { children: React.ReactNode }) {
  const viewer = useViewer();
  const router = useRouter();
  const path = usePathname();
  const toast = useToast();
  const { data, reload } = useCached(`favourites-${viewer?.id ?? "guest"}`, async () => {
    if (!viewer) return [];
    const { data, error } = await supabaseBrowser().from("favourites").select("restaurant_id").order("created_at", { ascending: false });
    if (error) throw error;
    return (data as { restaurant_id: string }[]).map((f) => f.restaurant_id);
  });
  // Hearts tapped but not saved yet, so they change colour straight away
  const [pending, setPending] = useState<Record<string, boolean>>({});

  const saved = data ?? [];
  const isOn = (id: string) => pending[id] ?? saved.includes(id);
  const ids = [...Object.keys(pending).filter((id) => pending[id] && !saved.includes(id)), ...saved.filter(isOn)];

  async function toggle(id: string, name: string) {
    if (!viewer) {
      toast("Log in to save your favourites", "info");
      return router.push(`/login?next=${encodeURIComponent(path)}`);
    }
    const on = !isOn(id);
    setPending((p) => ({ ...p, [id]: on }));
    const table = supabaseBrowser().from("favourites");
    const { error } = on ? await table.upsert({ user_id: viewer.id, restaurant_id: id }) : await table.delete().eq("restaurant_id", id);
    if (error) toast(errMsg(error), "error");
    else if (on) toast(`${name} saved to your favourites`);
    await reload();
    setPending(({ [id]: _done, ...rest }) => rest);
  }

  return <FavouritesCtx.Provider value={{ ids, toggle }}>{children}</FavouritesCtx.Provider>;
}

const LOOKS = {
  plain: "h-10 w-10 hover:bg-red-soft",
  boxed: "h-9 w-9 rounded-lg bg-white shadow-card hover:bg-red-soft",
  round: "h-11 w-11 bg-white shadow-card hover:bg-red-soft",
  soft: "h-11 w-11 bg-mist hover:bg-red-soft",
};

export function HeartButton({ id, name, look = "plain", className = "" }: { id: string; name: string; look?: keyof typeof LOOKS; className?: string }) {
  const { ids, toggle } = useFavourites();
  const on = ids.includes(id);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from favourites` : `Save ${name} to favourites`}
      onClick={() => toggle(id, name)}
      className={`flex shrink-0 items-center justify-center rounded-full text-red transition active:scale-90 ${LOOKS[look]} ${className}`}
    >
      <Heart size={20} strokeWidth={2} fill={on ? "currentColor" : "none"} aria-hidden />
    </button>
  );
}
