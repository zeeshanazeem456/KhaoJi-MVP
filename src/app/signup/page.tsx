"use client";
import Link from "next/link";
import { use, useState } from "react";
import { Bike, Store, UtensilsCrossed } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { errMsg, safePath } from "@/lib/format";
import { AuthCard } from "../AuthCard";

type SignupRole = "customer" | "restaurant" | "rider";

const ROLES = [
  { id: "customer" as const, label: "Order food", hint: "Hungry? Start here", icon: UtensilsCrossed },
  { id: "restaurant" as const, label: "Sell food", hint: "Dhabas, cafés, home chefs", icon: Store },
  { id: "rider" as const, label: "Deliver", hint: "Earn per trip plus bonuses", icon: Bike },
];

export default function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string; as?: string }> }) {
  const params = use(searchParams);
  const next = safePath(params.next);
  const [role, setRole] = useState<SignupRole>(ROLES.find((r) => r.id === params.as)?.id ?? "customer");
  const [form, setForm] = useState({ full_name: "", phone: "", email: "", password: "", restaurant_name: "", cuisine: "" });
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { data, error } = await supabaseBrowser().auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: {
          role,
          full_name: form.full_name,
          phone: form.phone,
          restaurant_name: form.restaurant_name,
          cuisine: form.cuisine,
        },
      },
    });
    if (error) {
      setBusy(false);
      return setError(/already registered/i.test(error.message) ? "That email already has an account. Log in with it, or use another email." : errMsg(error));
    }
    if (!data.session) {
      // Email confirmation is switched on in Supabase
      setBusy(false);
      return setInfo("Check your email to confirm your account, then log in.");
    }
    window.location.replace(role === "customer" ? next : "/"); // a full load, so nothing prepared for a guest is shown
  }

  return (
    <AuthCard title="Create an account" subtitle="What brings you to KhaoJi?">
      <div role="radiogroup" aria-label="Account type" className="mb-6 grid grid-cols-3 gap-2">
        {ROLES.map((r) => (
          <button
            key={r.id}
            type="button"
            role="radio"
            aria-checked={role === r.id}
            onClick={() => setRole(r.id)}
            className={`flex flex-col items-start gap-1.5 rounded-2xl border p-3 text-left transition ${
              role === r.id ? "border-red bg-red-soft text-red" : "border-line hover:bg-mist"
            }`}
          >
            <r.icon size={20} aria-hidden />
            <span className="text-sm font-bold leading-tight">{r.label}</span>
            <span className="text-[11px] leading-tight text-ink-muted">{r.hint}</span>
          </button>
        ))}
      </div>

      {info ? (
        <p role="status" className="rounded-2xl bg-ok-light p-4 text-ok">{info}</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="full_name" className="label">Full name</label>
            <input id="full_name" className="input" required value={form.full_name} onChange={set("full_name")} />
          </div>
          {role === "restaurant" && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="restaurant_name" className="label">Restaurant name</label>
                <input id="restaurant_name" className="input" required value={form.restaurant_name} onChange={set("restaurant_name")} />
              </div>
              <div>
                <label htmlFor="cuisine" className="label">Cuisine</label>
                <input id="cuisine" className="input" placeholder="Pakistani, BBQ…" value={form.cuisine} onChange={set("cuisine")} />
              </div>
            </div>
          )}
          <div>
            <label htmlFor="phone" className="label">Phone</label>
            <input id="phone" className="input" required placeholder="03xx xxxxxxx" value={form.phone} onChange={set("phone")} />
          </div>
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" className="input" type="email" required value={form.email} onChange={set("email")} />
          </div>
          <div>
            <label htmlFor="password" className="label">Password</label>
            <input id="password" className="input" type="password" minLength={6} required value={form.password} onChange={set("password")} />
          </div>
          {role !== "customer" && (
            <p className="rounded-xl bg-info-light px-3 py-2.5 text-sm text-info">
              {role === "restaurant" ? "Your restaurant goes live" : "You can start delivering"} once the KhaoJi team approves your account. That usually takes a day.
            </p>
          )}
          {error && <p role="alert" className="rounded-xl bg-red-light px-3 py-2 text-sm text-red">{error}</p>}
          <button type="submit" className="btn-primary min-h-[54px] w-full text-base" disabled={busy}>
            {busy ? "Creating…" : "Create account"}
          </button>
        </form>
      )}
      <p className="mt-5 text-center text-ink-muted">
        Already have an account?{" "}
        <Link href={next === "/" ? "/login" : `/login?next=${encodeURIComponent(next)}`} className="font-semibold text-red underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
    </AuthCard>
  );
}
