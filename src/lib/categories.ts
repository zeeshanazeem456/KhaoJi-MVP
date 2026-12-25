import { Beef, Coffee, CupSoda, Drumstick, Hamburger, Pizza, Salad, Soup, UtensilsCrossed, Sandwich, type LucideIcon } from "lucide-react";
import type { MenuItem } from "./types";

export type Category = { key: string; label: string; icon: LucideIcon; match: RegExp };

/** Home-screen categories. A restaurant belongs to every category its cuisine tags match. */
export const CATEGORIES: Category[] = [
  { key: "pakistani", label: "Pakistani", icon: Drumstick, match: /pakistani|desi|biryani|karahi|home/i },
  { key: "bbq", label: "BBQ", icon: Beef, match: /bbq|tikka|grill|kabab/i },
  { key: "burgers", label: "Burgers", icon: Hamburger, match: /burger/i },
  { key: "pizza", label: "Pizza", icon: Pizza, match: /pizza/i },
  { key: "chinese", label: "Chinese", icon: Soup, match: /chinese/i },
  { key: "fastfood", label: "Fast Food", icon: Sandwich, match: /fast ?food|fries|snack/i },
  { key: "healthy", label: "Healthy", icon: Salad, match: /healthy|salad|bowl/i },
];

export const categoryImage = (key: string) => `/food/cat-${key}.webp`;

export function inCategory(cuisine: string, key: string) {
  const c = CATEGORIES.find((x) => x.key === key);
  return c ? c.match.test(cuisine) : true;
}

/** Icon used when a restaurant or dish has no photo yet. */
export function cuisineIcon(cuisine: string): LucideIcon {
  return CATEGORIES.find((c) => c.match.test(cuisine))?.icon ?? UtensilsCrossed;
}

/** Icon for a dish without a photo. */
export function dishIcon(name: string, cuisine: string): LucideIcon {
  if (/chai|\btea\b|coffee|kahwa/i.test(name)) return Coffee;
  if (/drink|juice|lassi|shake|water/i.test(name)) return CupSoda;
  return cuisineIcon(cuisine);
}

const LATER = [/side|bread|extra|roti|naan|raita/i, /sweet|dessert|mithai/i, /drink|beverage|juice/i];

/** Menu sections in the order people read them: popular, mains, sides, sweets, drinks. */
export function menuSections(items: MenuItem[]): [string, MenuItem[]][] {
  const m = new Map<string, MenuItem[]>();
  items.forEach((i) => m.set(i.category, [...(m.get(i.category) ?? []), i]));
  const rank = (c: string) => LATER.findIndex((r) => r.test(c)) + 1;
  const top = (list: MenuItem[]) => Math.max(...list.map((i) => i.price));
  const sections = [...m.entries()].sort(([a, x], [b, y]) => rank(a) - rank(b) || top(y) - top(x));
  const popular = items.filter((i) => i.is_popular);
  return popular.length ? [["Popular", popular.sort((a, b) => b.price - a.price)], ...sections] : sections;
}

export const cuisineTags = (cuisine: string) =>
  cuisine.split(",").map((t) => t.trim()).filter(Boolean);
