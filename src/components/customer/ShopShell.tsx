"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, ClipboardList, House, MapPin, Search, ShoppingBag, User, type LucideIcon } from "lucide-react";
import { AddressProvider, useAddresses } from "@/components/Addresses";
import { CartProvider, useCart } from "@/components/Cart";
import { FavouritesProvider } from "@/components/Favourites";
import { Logo } from "@/components/Logo";
import { AddressSheet } from "./AddressSheet";
import { useViewer, ViewerProvider, type Viewer } from "./Viewer";

let here: string | null = null;
let before: string | null = null;
/** The shop page that was open before this one, for back arrows. */
export const cameFrom = () => before;

/** Everything around the shop's pages: header and footer on desktop, bottom bar on phones. */
export function ShopShell({ viewer, children }: { viewer: Viewer; children: React.ReactNode }) {
  const path = usePathname();
  useEffect(() => {
    if (path === here) return;
    before = here;
    here = path;
  }, [path]);
  const bar = TABS.some((t) => t.href === path && t.bar) || ["/customer/offers", "/customer/about"].includes(path);
  return (
    <ViewerProvider value={viewer}>
      <CartProvider>
        <AddressProvider>
          <FavouritesProvider>
            <div className="flex min-h-dvh flex-col">
              <SiteHeader path={path} />
              <main className={`flex-1 ${bar ? "pb-[calc(76px+env(safe-area-inset-bottom))] md:pb-0" : ""}`}>{children}</main>
              <SiteFooter />
            </div>
            {bar && <TabBar path={path} />}
          </FavouritesProvider>
        </AddressProvider>
      </CartProvider>
    </ViewerProvider>
  );
}

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/customer/restaurants", label: "Restaurants" },
  { href: "/customer/offers", label: "Offers" },
  { href: "/customer/about", label: "About" },
];

function SiteHeader({ path }: { path: string }) {
  const viewer = useViewer();
  const { label } = useAddresses();
  const { count } = useCart();
  const [sheet, setSheet] = useState(false);
  const links = viewer ? [...LINKS, { href: "/customer/orders", label: "Orders" }] : LINKS;
  const on = (href: string) => (href === "/" ? path === "/" : path.startsWith(href) || (href === "/customer/restaurants" && path.startsWith("/customer/r/")));

  return (
    <header className="sticky top-0 z-30 hidden border-b border-line bg-white md:block">
      <div className="site flex h-[76px] items-center gap-4">
        <Link href="/" className="rounded-lg" aria-label="KhaoJi home">
          <Logo size={48} />
        </Link>
        <nav aria-label="Main" className="ml-auto flex items-center gap-1 lg:gap-3">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={on(l.href) ? "page" : undefined} className={`rounded-lg px-2.5 py-2 text-[15px] font-medium transition hover:text-red ${on(l.href) ? "text-red" : "text-ink"}`}>
              {l.label}
            </Link>
          ))}
        </nav>
        <button onClick={() => setSheet(true)} aria-label={`Delivery address: ${label ?? "not set"}`} className="ml-2 hidden h-11 max-w-[210px] items-center gap-2 rounded-full bg-mist px-4 text-sm font-medium transition hover:bg-line lg:flex">
          <MapPin size={17} className="shrink-0 text-red" fill="currentColor" stroke="white" aria-hidden />
          <span className="truncate">{label ?? "Islamabad"}</span>
          <ChevronDown size={16} className="shrink-0 text-ink-muted" aria-hidden />
        </button>
        <Link href="/customer/restaurants?search=1" aria-label="Search" className="icon-btn">
          <Search size={20} aria-hidden />
        </Link>
        {count > 0 && (
          <Link href="/customer/cart" aria-label={`Cart, ${count} item${count > 1 ? "s" : ""}`} className="icon-btn relative">
            <ShoppingBag size={21} aria-hidden />
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red px-1 text-[11px] font-bold text-white tabular-nums">{count}</span>
          </Link>
        )}
        {viewer ? (
          <Link href="/customer/account" aria-label="Your account" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red text-base font-bold text-white transition hover:bg-red-dark">
            {viewer.name.charAt(0).toUpperCase() || <User size={19} aria-hidden />}
          </Link>
        ) : (
          <div className="flex gap-3">
            <Link href="/login" className="btn-outline min-h-[44px] rounded-[10px] px-6">Login</Link>
            <Link href="/signup" className="btn-primary min-h-[44px] rounded-[10px] px-6">Sign Up</Link>
          </div>
        )}
      </div>
      <AddressSheet open={sheet} onClose={() => setSheet(false)} returnTo={path} />
    </header>
  );
}

type Tab = { href: string; label: string; icon: LucideIcon; bar: boolean };
/** `bar` says whether the page itself shows the bottom bar. The restaurant list has a back arrow instead. */
const TABS: Tab[] = [
  { href: "/", label: "Home", icon: House, bar: true },
  { href: "/customer/restaurants", label: "Search", icon: Search, bar: false },
  { href: "/customer/orders", label: "Orders", icon: ClipboardList, bar: true },
  { href: "/customer/account", label: "Account", icon: User, bar: true },
];

function TabBar({ path }: { path: string }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 flex rounded-t-2xl bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(23,23,26,.08)] md:hidden">
      {TABS.map((t) => {
        const on = t.href === path;
        return (
          <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className={`flex flex-1 flex-col items-center gap-1 pb-3 pt-3 text-xs ${on ? "font-semibold text-red" : "font-medium text-ink-muted"}`}>
            <t.icon size={23} strokeWidth={1.8} fill={on ? "currentColor" : "none"} aria-hidden />
            <span className={`border-b-2 pb-px leading-tight ${on ? "border-red" : "border-transparent"}`}>{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function SiteFooter() {
  return (
    <footer className="mt-16 hidden border-t border-line bg-cream md:block">
      <div className="site flex flex-wrap items-center justify-between gap-x-10 gap-y-4 py-8 text-sm text-ink-muted">
        <Logo size={36} />
        <nav aria-label="More" className="flex flex-wrap gap-x-7 gap-y-2">
          <Link href="/customer/restaurants" className="hover:text-red">Restaurants</Link>
          <Link href="/customer/offers" className="hover:text-red">Offers</Link>
          <Link href="/customer/about" className="hover:text-red">About</Link>
          <Link href="/signup?as=restaurant" className="hover:text-red">Sell on KhaoJi</Link>
          <Link href="/signup?as=rider" className="hover:text-red">Ride for KhaoJi</Link>
        </nav>
        <p>© {new Date().getFullYear()} KhaoJi</p>
      </div>
    </footer>
  );
}
