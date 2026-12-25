"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Address } from "@/lib/types";

type Ctx = {
  addresses: Address[];
  selected: Address | null;
  select: (id: string) => void;
  reload: () => Promise<void>;
  loaded: boolean;
};

const AddressCtx = createContext<Ctx | null>(null);
const KEY = "khaoji-address";

/** The customer's saved addresses and which one they are ordering to. */
export function AddressProvider({ children }: { children: React.ReactNode }) {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    const { data } = await supabaseBrowser().from("addresses").select("*").order("created_at", { ascending: false });
    setAddresses((data as Address[]) ?? []);
    setLoaded(true);
  }, []);

  useEffect(() => {
    try {
      setSelectedId(localStorage.getItem(KEY));
    } catch {}
    reload();
  }, [reload]);

  const select = (id: string) => {
    setSelectedId(id);
    try {
      localStorage.setItem(KEY, id);
    } catch {}
  };

  const selected = addresses.find((a) => a.id === selectedId) ?? addresses[0] ?? null;
  return <AddressCtx.Provider value={{ addresses, selected, select, reload, loaded }}>{children}</AddressCtx.Provider>;
}

export function useAddresses() {
  const c = useContext(AddressCtx);
  if (!c) throw new Error("useAddresses must be used inside AddressProvider");
  return c;
}

/** Short form for headers: "House 12, Street 4, G-11/2, Islamabad" → "G-11/2, Islamabad" style trimming. */
export function shortAddress(a: Address | null) {
  if (!a) return "Add a delivery address";
  const parts = a.address.split(",").map((s) => s.trim()).filter(Boolean);
  return parts.length > 2 ? parts.slice(-2).join(", ") : a.address;
}
