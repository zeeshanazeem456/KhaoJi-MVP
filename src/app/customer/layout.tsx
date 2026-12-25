import { ShopArea } from "@/components/customer/ShopArea";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return <ShopArea>{children}</ShopArea>;
}
