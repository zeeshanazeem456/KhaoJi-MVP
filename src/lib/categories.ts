import { Beef, Drumstick, Hamburger, Pizza, Salad, Soup, UtensilsCrossed, Sandwich, type LucideIcon } from "lucide-react";
import { photo } from "./photos";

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

export const categoryImage = (key: string) => photo(`cat-${key}`);

export function inCategory(cuisine: string, key: string) {
  const c = CATEGORIES.find((x) => x.key === key);
  return c ? c.match.test(cuisine) : true;
}

/** Icon used when a restaurant or dish has no photo yet. */
export function cuisineIcon(cuisine: string): LucideIcon {
  return CATEGORIES.find((c) => c.match.test(cuisine))?.icon ?? UtensilsCrossed;
}

export const cuisineTags = (cuisine: string) =>
  cuisine.split(",").map((t) => t.trim()).filter(Boolean);
