"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bike, House, LayoutDashboard, LogOut, Receipt, Search, Settings, User, Users, UtensilsCrossed, Wallet, type LucideIcon,
} from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Role } from "@/lib/types";
import { Logo } from "./Logo";

type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean };

const NAV: Record<Role, NavItem[]> = {
  customer: [
    { href: "/customer", label: "Home", icon: House, exact: true },
    { href: "/customer/restaurants", label: "Search", icon: Search },
    { href: "/customer/orders", label: "Orders", icon: Receipt },
    { href: "/customer/account", label: "Account", icon: User },
  ],
  restaurant: [
    { href: "/restaurant", label: "Orders", icon: Receipt, exact: true },
    { href: "/restaurant/menu", label: "Menu", icon: UtensilsCrossed },
    { href: "/restaurant/earnings", label: "Earnings", icon: Wallet },
  ],
  rider: [
    { href: "/rider", label: "Deliveries", icon: Bike, exact: true },
    { href: "/rider/earnings", label: "Earnings", icon: Wallet },
  ],
  admin: [
    { href: "/admin", label: "Orders", icon: Receipt, exact: true },
    { href: "/admin/partners", label: "Partners", icon: Users },
    { href: "/admin/settings", label: "Settings", icon: Settings },
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  ],
};

const ROLE_TAG: Record<Role, string | null> = { customer: null, restaurant: "Restaurant", rider: "Rider", admin: "Admin" };

export function AppShell({ role, name, wide = false, children }: { role: Role; name: string; wide?: boolean; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const width = wide ? "max-w-6xl" : role === "customer" ? "max-w-6xl" : "max-w-xl";
  const active = (n: NavItem) => (n.exact ? path === n.href : path.startsWith(n.href));
  // Customer pages draw their own mobile headers (like the mockup); partner apps get a slim bar.
  const mobileBar = role !== "customer";

  async function logout() {
    await supabaseBrowser().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="min-h-dvh pb-24 sm:pb-10">
      <header className={`sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur ${mobileBar ? "" : "hidden sm:block"}`}>
        <div className={`mx-auto flex ${width} items-center justify-between gap-4 px-4 py-3`}>
          <Link href="/" className="flex items-center gap-2 rounded-lg">
            <Logo size={26} />
            {ROLE_TAG[role] && <span className="chip bg-red-light text-red">{ROLE_TAG[role]}</span>}
          </Link>
          <nav className="hidden items-center gap-1 sm:flex" aria-label="Main">
            {NAV[role].map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active(n) ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${active(n) ? "text-red" : "text-ink hover:text-red"}`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-ink-muted md:inline">{name}</span>
            <button onClick={logout} aria-label="Log out" className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-mist hover:text-red">
              <LogOut size={19} aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <main className={`mx-auto ${width} px-4 pb-6 pt-4 sm:pt-6`}>{children}</main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] sm:hidden">
        {NAV[role].map((n) => {
          const on = active(n);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={on ? "page" : undefined}
              className={`relative flex flex-1 flex-col items-center gap-0.5 pb-2 pt-2.5 text-[11px] font-medium ${on ? "text-red" : "text-ink-muted"}`}
            >
              <n.icon size={21} strokeWidth={on ? 2.4 : 1.8} aria-hidden />
              {n.label}
              {on && <span className="absolute bottom-1 h-0.5 w-6 rounded-full bg-red" />}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

/** Mobile page header: back arrow, centered title, optional right action (mockup style). */
export function PageHeader({ title, back, right }: { title: string; back?: string | (() => void); right?: React.ReactNode }) {
  const router = useRouter();
  return (
    <div className="mb-4 flex items-center gap-2">
      {back ? (
        <button
          onClick={() => (typeof back === "function" ? back() : router.push(back))}
          aria-label="Go back"
          className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full hover:bg-mist"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m15 18-6-6 6-6" /></svg>
        </button>
      ) : (
        <span className="w-8" />
      )}
      <h1 className="flex-1 text-center text-[17px] font-semibold sm:text-left sm:text-2xl sm:font-bold">{title}</h1>
      <div className="flex min-w-[32px] justify-end">{right}</div>
    </div>
  );
}
