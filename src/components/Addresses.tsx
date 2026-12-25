"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Address } from "@/lib/types";
import { useCached } from "@/hooks/useCached";
import { useViewer } from "./customer/Viewer";

type Ctx = {
  addresses: Address[];
  selected: Address | null;
  select: (id: string) => void;
  reload: () => Promise<void>;
  loaded: boolean;
  /** Address typed before logging in. The "new address" form starts with it. */
  draft: string;
  setDraft: (address: string) => void;
  /** Short text for headers, or null when no address is known yet. */
  label: string | null;
};

const AddressCtx = createContext<Ctx | null>(null);
const KEY = "khaoji-address";
const DRAFT_KEY = "khaoji-address-draft";

function remember(key: string, value: string) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {}
}

/** The customer's saved addresses and which one they are ordering to. */
export function AddressProvider({ children }: { children: React.ReactNode }) {
  const viewer = useViewer();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraftState] = useState("");

  const { data, reload } = useCached(`addresses-${viewer?.id ?? "guest"}`, async () => {
    if (!viewer) return [];
    const { data, error } = await supabaseBrowser().from("addresses").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data as Address[];
  });

  useEffect(() => {
    try {
      setSelectedId(localStorage.getItem(KEY));
      setDraftState(localStorage.getItem(DRAFT_KEY) ?? "");
    } catch {}
  }, []);

  const select = (id: string) => {
    setSelectedId(id);
    remember(KEY, id);
  };
  const setDraft = (address: string) => {
    setDraftState(address);
    remember(DRAFT_KEY, address);
  };

  const addresses = data ?? [];
  const selected = addresses.find((a) => a.id === selectedId) ?? addresses[0] ?? null;
  const label = selected ? shortAddress(selected.address) : draft ? shortAddress(draft) : null;
  return (
    <AddressCtx.Provider value={{ addresses, selected, select, reload, loaded: data !== null, draft, setDraft, label }}>{children}</AddressCtx.Provider>
  );
}

export function useAddresses() {
  const c = useContext(AddressCtx);
  if (!c) throw new Error("useAddresses must be used inside AddressProvider");
  return c;
}

/** Short form for headers: "House 12, Street 4, G-11/2, Islamabad" becomes "G-11/2, Islamabad". */
export function shortAddress(address: string) {
  const parts = address.split(",").map((s) => s.trim()).filter(Boolean);
  return parts.length > 2 ? parts.slice(-2).join(", ") : address;
}
