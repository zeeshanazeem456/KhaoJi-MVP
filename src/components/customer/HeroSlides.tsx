"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";

type Slide = { title: [string, string]; text: string; button: string; href: string; image: string; cutout?: boolean };

const SLIDES: Slide[] = [
  { title: ["Cravings?", "We’ve got you."], text: "Authentic desi flavours from your favourite restaurants.", button: "Explore Restaurants", href: "/customer/restaurants", image: "/brand/bowl.webp", cutout: true },
  { title: ["Straight off", "the coals."], text: "Tikka, kababs and karahi, still smoking when they reach you.", button: "Explore BBQ", href: "/customer/restaurants?cat=bbq", image: "/food/cover-bbq-small.webp" },
  { title: ["Burger", "o’clock?"], text: "Crispy zingers, smash patties and loaded fries.", button: "Explore Burgers", href: "/customer/restaurants?cat=burgers", image: "/food/cover-burger-small.webp" },
  { title: ["Pizza night?", "Sorted."], text: "Hot, cheesy and big enough to share.", button: "Explore Pizza", href: "/customer/restaurants?cat=pizza", image: "/food/cover-pizza-small.webp" },
];

/** The dark banner on the phone home screen. Swipe it, or let it move on its own. */
export function HeroSlides() {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);

  const go = (i: number) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" });

  useEffect(() => {
    if (SLIDES.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => go((at + 1) % SLIDES.length), 5000);
    return () => clearTimeout(t);
  }, [at]);

  return (
    <section aria-label="Highlights" className="relative overflow-hidden rounded-[26px] bg-[#171110] text-white">
      <div
        ref={track}
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
      >
        {SLIDES.map((s, i) => (
          <div key={s.href} className="relative h-[262px] w-full shrink-0 snap-center overflow-hidden">
            {s.cutout ? (
              <>
                <div aria-hidden className="absolute inset-0 bg-[radial-gradient(120%_90%_at_85%_55%,#4a2f25_0%,#241815_45%,#130e0d_100%)]" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.image} alt="" className="absolute -right-12 bottom-1 w-[66%] max-w-[300px]" />
              </>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.image} alt="" loading="lazy" className="absolute inset-y-0 right-0 h-full w-[72%] object-cover" />
            )}
            <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#130e0d] via-[#130e0d]/75 to-transparent" />
            <svg aria-hidden viewBox="0 0 358 262" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
              <path d="M236 0h122v74C330 52 290 34 236 0z" fill="#D90A1E" />
              <path d="M262 0h96v44C330 30 300 20 262 0z" fill="#B00718" />
              <path d="M0 196c26 30 62 52 112 66H0z" fill="#D90A1E" />
              <path d="M0 226c20 18 40 28 66 36H0z" fill="#B00718" />
            </svg>
            <div className="relative p-5 pt-6">
              <h2 className="text-[27px] font-bold leading-[1.18]">
                {s.title[0]}
                <br />
                {s.title[1]}
              </h2>
              <p className="mt-3 max-w-[215px] text-[15px] leading-snug text-white/90">{s.text}</p>
              <Link href={s.href} tabIndex={i === at ? 0 : -1} className="mt-4 inline-flex min-h-[44px] items-center gap-3 rounded-full bg-red px-5 text-[15px] font-semibold transition active:scale-[.98]">
                {s.button} <ArrowRight size={19} aria-hidden />
              </Link>
            </div>
          </div>
        ))}
      </div>
      {SLIDES.length > 1 && (
        <div className="absolute inset-x-0 bottom-3.5 flex items-center justify-center gap-2.5">
          {SLIDES.map((s, i) => (
            <button key={s.href} aria-label={`Slide ${i + 1}`} aria-current={i === at} onClick={() => go(i)} className={`h-[7px] rounded-full transition-all ${i === at ? "w-6 bg-white" : "w-[7px] bg-white/55"}`} />
          ))}
        </div>
      )}
    </section>
  );
}
