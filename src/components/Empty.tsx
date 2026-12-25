import type { LucideIcon } from "lucide-react";

export function Empty({ title, hint, icon: Icon, action }: { title: string; hint?: string; icon?: LucideIcon; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-mist px-6 py-10 text-center">
      {Icon && (
        <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white text-red shadow-card">
          <Icon size={24} aria-hidden />
        </span>
      )}
      <p className="font-semibold">{title}</p>
      {hint && <p className="mx-auto mt-1 max-w-xs text-sm text-ink-muted">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
