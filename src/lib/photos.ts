/** Photos shipped with the site, in public/food. Restaurants can upload their own, which are used first. */

/** Cover photo by cuisine, for restaurants that haven't uploaded one. First match wins. */
const COVERS: [RegExp, string][] = [
  [/biryani/i, "biryani"],
  [/pizza/i, "pizza"],
  [/burger|fast ?food/i, "burger"],
  [/chinese/i, "chinese"],
  [/healthy|salad/i, "healthy"],
  [/chai|tea|snack/i, "chai"],
  [/bbq|tikka|grill|kabab/i, "bbq"],
  [/pakistani|desi|karahi|home/i, "home"],
];

/** `small` is for cards and lists. The full size is for the top of a restaurant's page. */
export function coverOf(r: { cover_url: string | null; cuisine: string }, small = false): string | null {
  if (r.cover_url) return r.cover_url;
  const name = COVERS.find(([match]) => match.test(r.cuisine))?.[1];
  return name ? `/food/cover-${name}${small ? "-small" : ""}.webp` : null;
}
