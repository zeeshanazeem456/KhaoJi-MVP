"use client";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";

/**
 * Standard page body. On phones the title sits centred in a bar with a back arrow,
 * on desktop it is a normal heading.
 */
export function Page({ title, back, right, narrow = false, children }: { title: string; back?: string; right?: React.ReactNode; narrow?: boolean; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <div className={`site pb-8 md:pb-10 md:pt-10 ${narrow ? "!max-w-2xl" : ""}`}>
      <header className="sticky top-0 z-20 -mx-4 mb-3 grid h-[60px] grid-cols-[64px_1fr_64px] items-center bg-white/95 px-2 backdrop-blur md:static md:mx-0 md:mb-6 md:flex md:h-auto md:justify-between md:bg-transparent md:px-0">
        {back ? (
          <button onClick={() => router.push(back)} aria-label="Go back" className="icon-btn md:hidden">
            <ChevronLeft size={24} aria-hidden />
          </button>
        ) : (
          <span className="md:hidden" />
        )}
        <h1 className="truncate text-center text-lg font-bold md:text-left md:text-[32px] md:leading-tight">{title}</h1>
        <div className="flex justify-end pr-2 md:pr-0">{right}</div>
      </header>
      {children}
    </div>
  );
}
