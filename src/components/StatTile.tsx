export function StatTile({ label, value, hint, tone = "plain" }: { label: string; value: string; hint?: string; tone?: "plain" | "red" | "haldi" | "neel" }) {
  const red = tone !== "plain";
  return (
    <div className={`rounded-2xl p-4 ${red ? "bg-red text-white shadow-lift" : "bg-white shadow-card"}`}>
      <p className={`text-sm ${red ? "text-white/85" : "text-ink-muted"}`}>{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className={`mt-1 text-xs ${red ? "text-white/80" : "text-ink-muted"}`}>{hint}</p>}
    </div>
  );
}
