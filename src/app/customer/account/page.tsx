"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, ClipboardList, Heart, Info, LogOut, MapPin, Plus, Tag, Trash2 } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import { errMsg } from "@/lib/format";
import { useCached } from "@/hooks/useCached";
import { useAddresses } from "@/components/Addresses";
import { useFavourites } from "@/components/Favourites";
import { useToast } from "@/components/Toast";
import { Page } from "@/components/customer/Page";
import { useViewer } from "@/components/customer/Viewer";

export default function AccountPage() {
  const router = useRouter();
  const toast = useToast();
  const viewer = useViewer();
  const { addresses, loaded, reload } = useAddresses();
  const { ids: favourites } = useFavourites();
  const { data: me } = useCached(`me-${viewer?.id}`, async () => {
    const sb = supabaseBrowser();
    const { data: u } = await sb.auth.getUser();
    const { data, error } = await sb.from("profiles").select("*").eq("id", u.user!.id).single();
    if (error) throw error;
    return { ...(data as Profile), email: u.user!.email };
  });

  async function remove(id: string) {
    if (!window.confirm("Delete this address?")) return;
    const { error } = await supabaseBrowser().from("addresses").delete().eq("id", id);
    if (error) return toast(errMsg(error), "error");
    reload();
  }

  async function logout() {
    await supabaseBrowser().auth.signOut();
    router.replace("/");
    router.refresh();
  }

  const links = [
    { href: "/customer/orders", label: "My orders", icon: ClipboardList },
    { href: "/customer/restaurants?cat=favourites", label: "Favourite restaurants", icon: Heart, note: favourites.length || null },
    { href: "/customer/offers", label: "Offers", icon: Tag },
    { href: "/customer/about", label: "About KhaoJi", icon: Info },
  ];

  return (
    <Page title="Account" narrow>
      <div className="space-y-7">
        <div className="flex items-center gap-4">
          <span className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-red text-2xl font-bold text-white">{viewer?.name.charAt(0).toUpperCase()}</span>
          <div className="min-w-0">
            <p className="truncate text-xl font-bold">{viewer?.name}</p>
            {me && <p className="truncate text-sm text-ink-muted">{[me.phone, me.email].filter(Boolean).join(" · ")}</p>}
          </div>
        </div>

        <ul className="divide-y divide-line rounded-3xl px-5 shadow-card">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="flex min-h-[60px] items-center gap-4 font-medium hover:text-red">
                <l.icon size={21} className="text-red" aria-hidden />
                <span className="flex-1">{l.label}</span>
                {l.note && <span className="text-sm text-ink-muted">{l.note}</span>}
                <ChevronRight size={19} className="text-ink-faint" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="h2">Saved addresses</h2>
            <Link href="/customer/address/new?return=/customer/account" className="flex items-center gap-1 font-semibold text-red"><Plus size={17} aria-hidden />Add</Link>
          </div>
          {addresses.length === 0 ? (
            <p className="rounded-2xl bg-mist p-4 text-sm text-ink-muted">{loaded ? "No saved addresses yet." : "Loading…"}</p>
          ) : (
            <ul className="divide-y divide-line rounded-3xl shadow-card">
              {addresses.map((a) => (
                <li key={a.id} className="flex items-start gap-3 p-4">
                  <MapPin size={22} className="mt-0.5 shrink-0 text-red" fill="currentColor" stroke="white" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{a.label}</p>
                    <p className="text-sm text-ink-muted">{a.address}</p>
                    {a.details && <p className="text-xs text-ink-faint">{a.details}</p>}
                  </div>
                  <button onClick={() => remove(a.id)} aria-label={`Delete ${a.label} address`} className="icon-btn text-ink-muted hover:bg-red-soft hover:text-red">
                    <Trash2 size={18} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <button onClick={logout} className="btn-danger w-full"><LogOut size={18} aria-hidden /> Log out</button>
      </div>
    </Page>
  );
}
