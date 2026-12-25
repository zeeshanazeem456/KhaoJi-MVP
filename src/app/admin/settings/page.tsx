"use client";

import { supabaseBrowser } from "@/lib/supabase/client";
import type { AppSettings } from "@/lib/types";
import { errMsg } from "@/lib/format";
import { useSettings } from "@/hooks/useSettings";
import { useToast } from "@/components/Toast";

const NUM_FIELDS: { key: keyof AppSettings; label: string }[] = [
  { key: "delivery_fee", label: "Delivery fee charged to customer (Rs)" },
  { key: "rider_base_pay", label: "Rider base pay per delivery (Rs)" },
  { key: "peak_bonus", label: "Peak-hour bonus per delivery (Rs)" },
  { key: "daily_target", label: "Daily delivery target (count)" },
  { key: "daily_target_bonus", label: "Bonus for hitting the daily target (Rs)" },
];

export default function SettingsPage() {
  const toast = useToast();
  const { settings, setSettings } = useSettings();


  async function saveSettings() {
    if (!settings) return;
    const { id, ...rest } = settings;
    const { error } = await supabaseBrowser().from("app_settings").update(rest).eq("id", id);
    if (error) return toast(errMsg(error), "error");
    toast("Settings saved");
  }

  return (
    <div className="mx-auto max-w-xl">
      <section className="card space-y-4 p-5">
        <h2 className="h2">Fees and rider pay</h2>
        {!settings ? (
          <div className="h-40 animate-pulse rounded-3xl bg-mist" aria-label="Loading" />
        ) : (
          <>
            {NUM_FIELDS.map((f) => (
              <div key={f.key}>
                <label className="label">{f.label}</label>
                <input
                  className="input"
                  type="number"
                  min={0}
                  value={settings[f.key] as number}
                  onChange={(e) => setSettings({ ...settings, [f.key]: parseInt(e.target.value || "0", 10) })}
                />
              </div>
            ))}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Peak hours start</label>
                <input className="input" type="time" value={settings.peak_start.slice(0, 5)} onChange={(e) => setSettings({ ...settings, peak_start: e.target.value })} />
              </div>
              <div>
                <label className="label">Peak hours end</label>
                <input className="input" type="time" value={settings.peak_end.slice(0, 5)} onChange={(e) => setSettings({ ...settings, peak_end: e.target.value })} />
              </div>
            </div>
            <p className="rounded-xl bg-info-light p-3 text-sm text-info">
              Wallet payments are in <b>{settings.payments_mode}</b> mode. Switch to live only after the real JazzCash/Easypaisa
              integration is deployed (see README).
            </p>
            <button className="btn-primary w-full" onClick={saveSettings}>
              Save settings
            </button>
          </>
        )}
      </section>

    </div>
  );
}
