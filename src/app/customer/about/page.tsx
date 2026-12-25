import Link from "next/link";
import { ArrowRight, Bike, Store, UtensilsCrossed } from "lucide-react";
import { Page } from "@/components/customer/Page";

const CARDS = [
  { icon: UtensilsCrossed, title: "Order food", text: "Pick a restaurant, add what you're craving and follow your rider on the map until it arrives.", href: "/customer/restaurants", link: "Browse restaurants" },
  { icon: Store, title: "Sell on KhaoJi", text: "Dhabas, cafés and home chefs can add a menu, take orders live and see their earnings every day.", href: "/signup?as=restaurant", link: "Add your restaurant" },
  { icon: Bike, title: "Ride for KhaoJi", text: "Go online when it suits you and get paid for every trip, with extra for rush hour and daily targets.", href: "/signup?as=rider", link: "Become a rider" },
];

export default function AboutPage() {
  return (
    <Page title="About KhaoJi" back="/">
      <div className="max-w-2xl space-y-3 text-[17px] leading-relaxed text-ink-muted">
        <p className="text-2xl font-bold leading-snug text-ink">Your favourite food, delivered across Islamabad &amp; Rawalpindi.</p>
        <p>KhaoJi brings the twin cities&apos; restaurants, dhabas and home kitchens to your door. Mangwao te khao!</p>
      </div>
      <ul className="mt-8 grid gap-5 md:grid-cols-3">
        {CARDS.map((c) => (
          <li key={c.title} className="flex flex-col rounded-3xl p-6 shadow-card">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-light text-red"><c.icon size={26} aria-hidden /></span>
            <h2 className="mt-4 text-xl font-bold">{c.title}</h2>
            <p className="mt-1.5 flex-1 text-ink-muted">{c.text}</p>
            <Link href={c.href} className="mt-4 inline-flex items-center gap-2 font-semibold text-red hover:underline">{c.link} <ArrowRight size={18} aria-hidden /></Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-sm text-ink-muted">
        Food photos by photographers on Unsplash and Pexels. <a href="/food/credits.json" className="underline hover:text-red">Full list</a>
      </p>
    </Page>
  );
}
