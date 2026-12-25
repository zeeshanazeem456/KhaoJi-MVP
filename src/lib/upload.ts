import { supabaseBrowser } from "./supabase/client";

/** Shrinks a photo in the browser (max side, JPEG) so uploads stay small on mobile data. */
async function shrink(file: File, maxSide: number): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Could not read that image"))), "image/jpeg", 0.85));
}

/**
 * Uploads to the public "images" bucket under <restaurantId>/ and returns the public URL.
 * Storage rules only let a restaurant write inside its own folder.
 */
export async function uploadRestaurantImage(restaurantId: string, kind: "logo" | "cover" | "item", file: File) {
  if (!file.type.startsWith("image/")) throw new Error("Choose a photo (JPG or PNG)");
  const blob = await shrink(file, kind === "logo" ? 400 : 1400);
  const path = `${restaurantId}/${kind}-${Date.now()}.jpg`;
  const sb = supabaseBrowser();
  const { error } = await sb.storage.from("images").upload(path, blob, { contentType: "image/jpeg", upsert: true });
  if (error) throw error;
  return sb.storage.from("images").getPublicUrl(path).data.publicUrl;
}
