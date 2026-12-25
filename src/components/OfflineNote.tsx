import { WifiOff } from "lucide-react";

/** Shown above live orders while they can't be refreshed. */
export function OfflineNote({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="mb-4 flex items-center gap-2.5 rounded-xl bg-warn-light px-4 py-3 text-sm font-medium text-warn">
      <WifiOff size={18} className="shrink-0" aria-hidden /> {children}
    </p>
  );
}
