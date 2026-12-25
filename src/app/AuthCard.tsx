import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { LogoStacked } from "@/components/Logo";

/** Login and sign-up. The splash screen's look on top, or beside the form on desktop. */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-white md:grid md:grid-cols-2">
      <div className="relative flex flex-col items-center overflow-hidden pb-24 pt-[max(40px,env(safe-area-inset-top))] text-center md:sticky md:top-0 md:h-dvh md:justify-center md:pb-40 md:pt-0">
        <Link href="/" aria-label="Back to the home page" className="icon-btn absolute left-3 top-[max(12px,env(safe-area-inset-top))] text-red md:left-6 md:top-6">
          <ChevronLeft size={24} aria-hidden />
        </Link>
        <LogoStacked width={170} className="md:hidden" />
        <LogoStacked width={270} className="hidden md:inline-flex" />
        <p className="mt-4 hidden max-w-xs text-lg text-ink-muted md:block">Your favourite food, delivered across Islamabad &amp; Rawalpindi.</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/skyline.webp" alt="" className="absolute inset-x-0 bottom-9 w-full max-w-none opacity-80 mix-blend-multiply [mask-image:linear-gradient(transparent,#000_60%)] md:bottom-24" />
        <svg aria-hidden viewBox="0 0 390 90" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-[72px] w-full md:h-[150px]">
          <path d="M0 40C70 4 130 6 200 30s130 26 190-6v66H0z" fill="#B00718" />
          <path d="M0 54c80-30 140-22 210 0s120 18 180-8v44H0z" fill="#D90A1E" />
        </svg>
      </div>
      <div className="relative flex-1 bg-white px-5 pb-10 pt-7 md:flex md:items-center md:px-10 md:py-12">
        <div className="mx-auto w-full max-w-[420px]">
          <h1 className="h1">{title}</h1>
          <p className="mb-6 mt-1 text-ink-muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
