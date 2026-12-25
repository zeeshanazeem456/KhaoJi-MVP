import { Logo } from "@/components/Logo";

export function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-red sm:items-center sm:justify-center sm:py-10">
      <div className="px-6 pb-10 pt-12 text-center text-white sm:pb-8 sm:pt-0">
        <Logo tone="white" size={44} />
        <p className="mt-1 text-lg font-medium text-white/95">Mangwao Te Khao!</p>
        <p className="mx-auto mt-2 max-w-xs text-sm text-white/80">Your favourite food, delivered across Islamabad &amp; Rawalpindi.</p>
      </div>
      <div className="relative flex-1 rounded-t-[32px] bg-white px-5 pb-10 pt-8 sm:w-full sm:max-w-md sm:flex-none sm:rounded-3xl sm:shadow-card">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="h1">{title}</h1>
          <p className="mb-6 mt-1 text-ink-muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
