import { AppShell } from "@/components/AppShell";
import { CartProvider } from "@/components/Cart";
import { AddressProvider } from "@/components/Addresses";
import { requireRole } from "@/lib/auth";

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("customer");
  return (
    <CartProvider>
      <AddressProvider>
        <AppShell role="customer" name={profile.full_name}>
          {children}
        </AppShell>
      </AddressProvider>
    </CartProvider>
  );
}
