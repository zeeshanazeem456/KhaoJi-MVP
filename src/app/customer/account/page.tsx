"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, MapPin, Plus, Trash2 } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import { errMsg } from "@/lib/format";
import { PageHeader } from "@/components/AppShell";
import { useAddresses } from "@/components/Addresses";
import { useToast } from "@/components/Toast";

export default function AccountPage() {
  const router = useRouter();
  const toast = useToast();
  const { addresses, reload } = useAddresses();
  const [me, setMe] = useState<(Profile & { email?: string }) | null>(null);

  useEffect(() => {
    (async () => {
      const sb = supabaseBrowser();
      const { data: u } = await sb.auth.getUser();
      if (!u.user) return;
      const { data } = await sb.from("profiles").select("*").eq("id", u.user.id).single();
      setMe({ ...(data as Profile), email: u.user.email });
    })();
  }, []);

  async function remove(id: string) {
    if (!window.confirm("Delete this address?")) return;
    const { error } = await supabaseBrowser().from("addresses").delete().eq("id", id);
    if (error) return toast(errMsg(error), "error");
    reload();
  }

  async function logout() {
    await supabaseBrowser().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader title="Account" />
      {me && (
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-red text-2xl font-bold text-white">{me.full_name.charAt(0)}</span>
          <div>
            <p className="text-lg font-semibold">{me.full_name}</p>
            <p className="text-sm text-ink-muted">{me.phone}</p>
            <p className="text-sm text-ink-muted">{me.email}</p>
          </div>
        </div>
      )}

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">Saved addresses</h2>
          <Link href="/customer/address/new?return=/customer/account" className="flex items-center gap-1 text-sm font-semibold text-red"><Plus size={16} aria-hidden />Add</Link>
        </div>
        {addresses.length === 0 ? (
          <p className="rounded-2xl bg-mist p-4 text-sm text-ink-muted">No saved addresses yet.</p>
        ) : (
          <ul className="divide-y divide-line rounded-2xl shadow-card">
            {addresses.map((a) => (
              <li key={a.id} className="flex items-start gap-3 p-4">
                <MapPin size={20} className="mt-0.5 shrink-0 text-red" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{a.label}</p>
                  <p className="text-sm text-ink-muted">{a.address}</p>
                  {a.details && <p className="text-xs text-ink-faint">{a.details}</p>}
                </div>
                <button onClick={() => remove(a.id)} aria-label={`Delete ${a.label} address`} className="flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-red-soft hover:text-red">
                  <Trash2 size={17} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <button onClick={logout} className="btn-danger w-full"><LogOut size={18} aria-hidden /> Log out</button>
    </div>
  );
}
