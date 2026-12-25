"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg } from "@/lib/format";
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
  /** Everything the customer pays. The database works it out again when the order is placed. */
  totals: { delivery: number; platform: number; discount: number; total: number };
  /** Rupees still missing to reach the restaurant's minimum order. */
  missing: number;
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
  const [checked, setChecked] = useState<{ discount: number; error: string | null }>({ discount: 0, error: null });
  const fees = useFees();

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

  // Check the code again whenever the basket changes
  useEffect(() => {
    if (!code || !subtotal) return setChecked({ discount: 0, error: null });
    let stale = false;
    const t = setTimeout(async () => {
      const { data, error } = await discountFor(code, subtotal);
      if (!stale) setChecked(error ? { discount: 0, error: errMsg(error) } : { discount: data as number, error: null });
    }, 250);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [code, subtotal]);

  const save = (c: Cart) => {
    setCart(c);
    try {
      if (c && c.lines.length) localStorage.setItem(KEY, JSON.stringify(c));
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

  const delivery = fees?.delivery_fee ?? 0;
  const platform = fees?.platform_fee ?? 0;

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
      save(lines.length ? { ...cart, lines } : null);
    },
    replace: save,
    clear() {
      save(null);
      saveCode(null);
    },
    count,
    subtotal,
    totals: { delivery, platform, discount: checked.discount, total: subtotal + delivery + platform - checked.discount },
    missing: Math.max(0, (cart?.min_order ?? 0) - subtotal),
    promo: code ? { code, error: checked.error } : null,
    async applyPromo(raw) {
      const wanted = raw.trim().toUpperCase();
      if (!wanted) return "Type a promo code first";
      const { data, error } = await discountFor(wanted, subtotal);
      if (error) return errMsg(error);
      saveCode(wanted);
      setChecked({ discount: data as number, error: null });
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
