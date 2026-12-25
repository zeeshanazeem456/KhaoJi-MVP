/**
 * Demo photos shipped in /public/demo. Add a file name here (without .jpg)
 * once the photo is placed at public/demo/<name>.jpg. Anything not listed
 * falls back to a clean placeholder, so missing photos never break a screen.
 */
const AVAILABLE = new Set<string>([]);

export function photo(name: string): string | null {
  return AVAILABLE.has(name) ? `/demo/${name}.jpg` : null;
}
