"use client";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Crosshair, LoaderCircle } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg } from "@/lib/format";
import { useAddresses } from "@/components/Addresses";
import { useToast } from "@/components/Toast";
import { Page } from "@/components/customer/Page";
import { safePath } from "@/lib/format";

const PinPicker = dynamic(() => import("@/components/Map").then((m) => m.PinPicker), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-2xl bg-mist" />,
});

const LABELS = ["Home", "Hostel", "Work", "Other"];

function NewAddress() {
  const router = useRouter();
  const params = useSearchParams();
  const returnTo = safePath(params.get("return"));
  const toast = useToast();
  const { reload, select, draft, setDraft } = useAddresses();
  const [label, setLabel] = useState("Home");
  const [address, setAddress] = useState("");
  const [details, setDetails] = useState("");
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [busy, setBusy] = useState(false);

  // Start with what they typed on the home page
  useEffect(() => {
    if (draft) setAddress((a) => a || draft);
  }, [draft]);

  function locate() {
    if (!("geolocation" in navigator)) return toast("Your browser can't share location. Tap the map instead.", "error");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPin({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocating(false);
      },
      () => {
        setLocating(false);
        toast("Couldn't get your location. Allow location access, or tap the map.", "error");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (address.trim().length < 8) return toast("Add house number, street and sector", "error");
    setBusy(true);
    const sb = supabaseBrowser();
    const { data: u } = await sb.auth.getUser();
    const { data, error } = await sb
      .from("addresses")
      .insert({ user_id: u.user!.id, label, address: address.trim(), details: details.trim(), lat: pin?.lat ?? null, lng: pin?.lng ?? null })
      .select("id")
      .single();
    setBusy(false);
    if (error) return toast(errMsg(error), "error");
    await reload();
    select(data.id);
    setDraft("");
    toast("Address saved");
    router.push(returnTo);
  }

  return (
    <Page title="New Address" back={returnTo} narrow>
      <form onSubmit={save} className="space-y-5">
      <div role="radiogroup" aria-label="Address label" className="flex gap-2">
        {LABELS.map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={label === l}
            onClick={() => setLabel(l)}
            className={`min-h-[38px] rounded-full px-4 text-sm font-medium ${label === l ? "bg-red text-white" : "bg-mist hover:bg-red-soft"}`}
          >
            {l}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor="address" className="label">Address</label>
        <input id="address" className="input" required placeholder="House 12, Street 4, G-11/2, Islamabad" value={address} onChange={(e) => setAddress(e.target.value)} />
      </div>
      <div>
        <label htmlFor="details" className="label">
          Directions for the rider <span className="font-normal text-ink-muted">(optional)</span>
        </label>
        <input id="details" className="input" placeholder="Black gate, 2nd floor, near the mosque" value={details} onChange={(e) => setDetails(e.target.value)} />
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="label mb-0">Pin on the map</span>
          <button type="button" onClick={locate} className="flex items-center gap-1.5 text-sm font-semibold text-red">
            {locating ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : <Crosshair size={16} aria-hidden />}
            Use my location
          </button>
        </div>
        <PinPicker value={pin} onChange={setPin} />
        <p className="mt-1.5 text-xs text-ink-muted">
          {pin ? "Pin set. Drag it if it's not exactly right." : "Tap the map where you want the food delivered. It helps the rider find you."}
        </p>
      </div>

      <button type="submit" className="btn-primary w-full min-h-[50px]" disabled={busy}>
        {busy ? "Saving…" : "Save address"}
      </button>
      </form>
    </Page>
  );
}

export default function NewAddressPage() {
  return (
    <Suspense>
      <NewAddress />
    </Suspense>
  );
}
