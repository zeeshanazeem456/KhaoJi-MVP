"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { PromoCode } from "@/lib/types";
import { errMsg, pkr } from "@/lib/format";
import { offerRules } from "@/hooks/useOffers";
import { useToast } from "@/components/Toast";

const BLANK = { code: "", title: "", kind: "flat" as PromoCode["kind"], amount: "", max_discount: "", min_order: "", first_order_only: false, per_customer: "1", ends_on: "" };

/** Admin: add promo codes, switch them on and off. Codes are kept, so old orders still make sense. */
export function PromoCodes() {
  const toast = useToast();
  const [codes, setCodes] = useState<PromoCode[] | null>(null);
  const [form, setForm] = useState(BLANK);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  const load = useCallback(async () => {
    const { data, error } = await supabaseBrowser().from("promo_codes").select("*").order("created_at", { ascending: false });
    if (error) return toast(errMsg(error), "error");
    setCodes(data as PromoCode[]);
  }, [toast]);
  useEffect(() => {
    load();
  }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const code = form.code.trim().toUpperCase();
    if (!/^[A-Z0-9]{3,20}$/.test(code)) return toast("Use 3 to 20 letters and numbers for the code", "error");
    const num = (v: string) => parseInt(v, 10) || 0;
    if (num(form.amount) < 1 || (form.kind === "percent" && num(form.amount) > 100)) return toast("Check the discount amount", "error");
    setBusy(true);
    const { error } = await supabaseBrowser().from("promo_codes").insert({
      code,
      title: form.title.trim() || (form.kind === "flat" ? `${pkr(num(form.amount))} off` : `${num(form.amount)}% off`),
      kind: form.kind,
      amount: num(form.amount),
      max_discount: form.kind === "percent" ? num(form.max_discount) || null : null,
      min_order: num(form.min_order),
      first_order_only: form.first_order_only,
      per_customer: num(form.per_customer) || 1,
      ends_at: form.ends_on ? new Date(`${form.ends_on}T23:59:59`).toISOString() : null,
    });
    setBusy(false);
    if (error) return toast(error.code === "23505" ? `${code} already exists` : errMsg(error), "error");
    toast(`${code} is live`);
    setForm(BLANK);
    setAdding(false);
    load();
  }

  async function toggle(c: PromoCode) {
    const { error } = await supabaseBrowser().from("promo_codes").update({ is_active: !c.is_active }).eq("code", c.code);
    if (error) return toast(errMsg(error), "error");
    load();
  }

  return (
    <section className="card space-y-4 p-5">
      <div className="flex items-center justify-between">
        <h2 className="h2">Promo codes</h2>
        {!adding && <button className="btn-outline btn-sm" onClick={() => setAdding(true)}><Plus size={16} aria-hidden /> New code</button>}
      </div>
      <p className="text-sm text-ink-muted">KhaoJi pays for these discounts. Restaurants still earn on the full food price.</p>

      {adding && (
        <form onSubmit={add} className="grid grid-cols-2 gap-3 rounded-2xl border border-line p-4">
          <div>
            <label htmlFor="p-code" className="label">Code</label>
            <input id="p-code" className="input uppercase placeholder:normal-case" required placeholder="EIDMUBARAK" value={form.code} onChange={set("code")} />
          </div>
          <div>
            <label htmlFor="p-title" className="label">What customers see</label>
            <input id="p-title" className="input" placeholder="Rs 100 off for Eid" value={form.title} onChange={set("title")} />
          </div>
          <div>
            <label htmlFor="p-kind" className="label">Discount type</label>
            <select id="p-kind" className="input" value={form.kind} onChange={set("kind")}>
              <option value="flat">Rupees off</option>
              <option value="percent">Percent off</option>
            </select>
          </div>
          <div>
            <label htmlFor="p-amount" className="label">{form.kind === "flat" ? "Rupees off" : "Percent off"}</label>
            <input id="p-amount" className="input" type="number" min={1} max={form.kind === "percent" ? 100 : undefined} required value={form.amount} onChange={set("amount")} />
          </div>
          {form.kind === "percent" && (
            <div>
              <label htmlFor="p-max" className="label">Most it can take off (Rs)</label>
              <input id="p-max" className="input" type="number" min={1} placeholder="No limit" value={form.max_discount} onChange={set("max_discount")} />
            </div>
          )}
          <div>
            <label htmlFor="p-min" className="label">Smallest order (Rs)</label>
            <input id="p-min" className="input" type="number" min={0} placeholder="0" value={form.min_order} onChange={set("min_order")} />
          </div>
          <div>
            <label htmlFor="p-times" className="label">Times per customer</label>
            <input id="p-times" className="input" type="number" min={1} value={form.per_customer} onChange={set("per_customer")} />
          </div>
          <div>
            <label htmlFor="p-ends" className="label">Last day</label>
            <input id="p-ends" className="input" type="date" value={form.ends_on} onChange={set("ends_on")} />
          </div>
          <label className="col-span-2 flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-5 w-5 accent-red" checked={form.first_order_only} onChange={(e) => setForm({ ...form, first_order_only: e.target.checked })} />
            Only for a customer&apos;s first order
          </label>
          <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Add code"}</button>
          <button type="button" className="btn-secondary" onClick={() => setAdding(false)}>Cancel</button>
        </form>
      )}

      {codes === null ? (
        <div className="h-16 animate-pulse rounded-2xl bg-mist" role="status" aria-label="Loading promo codes" />
      ) : codes.length === 0 ? (
        <p className="rounded-xl bg-mist px-4 py-3 text-sm text-ink-muted">No promo codes yet.</p>
      ) : (
        <ul className="divide-y divide-line">
          {codes.map((c) => {
            const ended = !!c.ends_at && new Date(c.ends_at) < new Date();
            return (
              <li key={c.code} className="flex items-center gap-3 py-3">
                <div className={`min-w-0 flex-1 ${c.is_active && !ended ? "" : "opacity-55"}`}>
                  <p className="font-semibold">{c.code} <span className="font-normal text-ink-muted">{c.title}</span></p>
                  <p className="text-xs text-ink-muted">{ended ? "Ended. " : ""}{offerRules(c)}</p>
                </div>
                <button className={c.is_active ? "btn-secondary btn-sm" : "btn-outline btn-sm"} onClick={() => toggle(c)}>{c.is_active ? "Switch off" : "Switch on"}</button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
