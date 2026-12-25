import { getShopper } from "@/lib/auth";
import { ShopShell } from "./ShopShell";

/** Wraps every page shoppers see, for guests and logged-in customers. */
export async function ShopArea({ children }: { children: React.ReactNode }) {
  const me = await getShopper();
  return <ShopShell viewer={me && { id: me.id, name: me.full_name }}>{children}</ShopShell>;
}
