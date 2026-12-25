import { HomePage } from "@/components/customer/HomePage";
import { ShopArea } from "@/components/customer/ShopArea";

/** The shop's home page. ShopArea sends restaurants, riders and admins to their own section. */
export default function Home() {
  return (
    <ShopArea>
      <HomePage />
    </ShopArea>
  );
}
