import { redirect } from "next/navigation";
import { supabaseServer } from "./supabase/server";
import type { Profile, Role } from "./types";

/** The logged-in person's profile, or null for a guest. */
async function getProfile(): Promise<Profile | null> {
  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return data as Profile | null;
}

/** Server-side guard for a partner section. Redirects anyone who doesn't belong. */
export async function requireRole(role: Role): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.status !== "approved") redirect("/pending");
  if (profile.role !== role) redirect("/");
  return profile;
}

/** For the shop: guests (null) and customers may stay, partners go to their own section. */
export async function getShopper(): Promise<Profile | null> {
  const profile = await getProfile();
  if (profile && profile.status !== "approved") redirect("/pending");
  if (profile && profile.role !== "customer") redirect(`/${profile.role}`);
  return profile;
}
