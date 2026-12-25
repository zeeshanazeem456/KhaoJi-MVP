"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg, pkr } from "@/lib/format";
import { useFees } from "@/hooks/useFees";

export type CartLine = { menu_item_id: string; name: string; price: number; qty: number; image_url?: string | null };
export type Cart = { restaurant_id: string; restaurant_name: string; min_order?: number; lines: CartLine[] } | null;
type CartRestaurant = { id: string; name: string; min_order: number };

type CartApi = {
  cart: Cart;
  /** False until the saved cart has been read, so screens don't flash "empty". */
  ready: boolean;
  add: (r: CartRestaurant, item: Omit<CartLine, "qty">) => void;
  setQty: (menuItemId: string, qty: number) => void;
  replace: (cart: Cart) => void;
  clear: () => void;
  count: number;
  subtotal: number;
  /** Everything the customer pays, or null until the fees have loaded. The database works it out again when the order is placed. */
  totals: { delivery: number; platform: number; discount: number; total: number } | null;
  /** False while the promo code is still being checked for this basket. */
  settled: boolean;
  /** Why this basket can't be ordered right now, in words for the customer. */
  problem: string | null;
  /** True when the fees couldn't be loaded. */
  offline: boolean;
  /** Fetches today's prices, minimum order and fees, and checks the promo code again. */
  refresh: () => Promise<void>;
  promo: { code: string; error: string | null } | null;
  /** Returns a message when the code can't be used. */
  applyPromo: (code: string) => Promise<string | null>;
  removePromo: () => void;
};

const Ctx = createContext<CartApi | null>(null);
const KEY = "khaoji-cart";
const PROMO_KEY = "khaoji-promo";

const discountFor = (code: string, subtotal: number) => supabaseBrowser().rpc("promo_discount", { p_code: code, p_subtotal: subtotal });

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart>(null);
  const [ready, setReady] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [checked, setChecked] = useState({ basket: "", discount: 0, error: null as string | null });
  const [round, setRound] = useState(0);
  const [shop, setShop] = useState<{ id: string; open: boolean; soldOut: string[] } | null>(null);
  const { data: fees, failed, reload: reloadFees } = useFees();
  const latest = useRef(cart);
  latest.current = cart;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setCart(JSON.parse(raw));
      setCode(localStorage.getItem(PROMO_KEY));
    } catch {}
    setReady(true);
  }, []);

  const count = cart?.lines.reduce((s, l) => s + l.qty, 0) ?? 0;
  const subtotal = cart?.lines.reduce((s, l) => s + l.qty * l.price, 0) ?? 0;
  const basket = code && subtotal ? `${code} ${subtotal}` : "";

  // Check the code again whenever the basket changes
  useEffect(() => {
    if (!code || !subtotal) return setChecked({ basket: "", discount: 0, error: null });
    let stale = false;
    const t = setTimeout(async () => {
      const { data, error } = await discountFor(code, subtotal);
      if (!stale) setChecked({ basket: `${code} ${subtotal}`, discount: error ? 0 : (data as number), error: error && errMsg(error) });
    }, 250);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [code, subtotal, round]);

  const save = (wanted: Cart) => {
    const c = wanted?.lines.length ? wanted : null;
    setCart(c);
    try {
      if (c) localStorage.setItem(KEY, JSON.stringify(c));
      else localStorage.removeItem(KEY);
    } catch {}
  };
  const saveCode = (c: string | null) => {
    setCode(c);
    try {
      if (c) localStorage.setItem(PROMO_KEY, c);
      else localStorage.removeItem(PROMO_KEY);
    } catch {}
  };

  async function refresh() {
    const asked = latest.current;
    if (!asked) return;
    const sb = supabaseBrowser();
    const ids = asked.lines.map((l) => l.menu_item_id);
    const [r, m] = await Promise.all([
      sb.from("restaurants").select("name,min_order,is_open").eq("id", asked.restaurant_id).single(),
      sb.from("menu_items").select("id,name,price,is_available,image_url").in("id", ids),
      reloadFees(),
    ]);
    setRound((n) => n + 1);
    const now = latest.current; // it may have changed while we waited
    if (r.error || m.error || !now || now.restaurant_id !== asked.restaurant_id) return;
    const menu = new Map(m.data.map((d) => [d.id as string, d]));
    save({
      ...now,
      restaurant_name: r.data.name,
      min_order: r.data.min_order,
      lines: now.lines
        .filter((l) => menu.has(l.menu_item_id) || !ids.includes(l.menu_item_id)) // dishes taken off the menu leave the cart
        .map((l) => {
          const d = menu.get(l.menu_item_id);
          return d ? { ...l, name: d.name, price: d.price, image_url: d.image_url } : l;
        }),
    });
    setShop({ id: asked.restaurant_id, open: r.data.is_open, soldOut: m.data.filter((d) => !d.is_available).map((d) => d.id) });
  }

  function findProblem() {
    if (!cart) return null;
    const known = shop?.id === cart.restaurant_id ? shop : null;
    if (known && !known.open) return `${cart.restaurant_name} is closed right now.`;
    const gone = cart.lines.find((l) => known?.soldOut.includes(l.menu_item_id));
    if (gone) return `${gone.name} is sold out. Remove it to order.`;
    const min = cart.min_order ?? 0;
    return subtotal < min ? `Add ${pkr(min - subtotal)} more to order. The minimum at ${cart.restaurant_name} is ${pkr(min)}.` : null;
  }

  const api: CartApi = {
    cart,
    ready,
    add(r, item) {
      // One restaurant per order: adding from another restaurant starts a new cart
      const lines = cart?.restaurant_id === r.id ? cart.lines : [];
      const existing = lines.some((l) => l.menu_item_id === item.menu_item_id);
      save({
        restaurant_id: r.id,
        restaurant_name: r.name,
        min_order: r.min_order,
        lines: existing ? lines.map((l) => (l.menu_item_id === item.menu_item_id ? { ...l, qty: l.qty + 1 } : l)) : [...lines, { ...item, qty: 1 }],
      });
    },
    setQty(id, qty) {
      if (!cart) return;
      const lines = cart.lines.map((l) => (l.menu_item_id === id ? { ...l, qty } : l)).filter((l) => l.qty > 0);
      save({ ...cart, lines });
    },
    replace: save,
    clear() {
      save(null);
      saveCode(null);
    },
    count,
    subtotal,
    totals: fees && { delivery: fees.delivery_fee, platform: fees.platform_fee, discount: checked.discount, total: subtotal + fees.delivery_fee + fees.platform_fee - checked.discount },
    settled: checked.basket === basket,
    problem: findProblem(),
    offline: failed && !fees,
    refresh,
    promo: code ? { code, error: checked.error } : null,
    async applyPromo(raw) {
      const wanted = raw.trim().toUpperCase();
      if (!wanted) return "Type a promo code first";
      const { data, error } = await discountFor(wanted, subtotal);
      if (error) return errMsg(error);
      saveCode(wanted);
      setChecked({ basket: `${wanted} ${subtotal}`, discount: data as number, error: null });
      return null;
    },
    removePromo: () => saveCode(null),
  };

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
}

/** For screens that show the cart: gets today's prices when they open and when the customer comes back to them. */
export function useFreshCart() {
  const { ready, refresh } = useCart();
  const run = useRef(refresh);
  run.current = refresh;
  useEffect(() => {
    if (!ready) return;
    const update = () => {
      if (document.visibilityState === "visible") run.current();
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, [ready]);
}
