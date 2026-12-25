"use client";
import { useEffect, useState } from "react";
import { LogoStacked } from "@/components/Logo";

const markSeen = () => {
  document.documentElement.dataset.splash = "seen";
};

/** Opening screen on phones. CSS fades it out after two seconds, a tap skips it. */
export function Splash() {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      markSeen();
      setGone(true);
    }, 2700);
    return () => clearTimeout(t);
  }, []);
  if (gone) return null;

  return (
    <div
      className="splash fixed inset-0 z-[60] overflow-hidden bg-cream md:hidden"
      onClick={() => {
        markSeen();
        setGone(true);
      }}
    >
      <div className="absolute inset-x-0 top-[19%] flex justify-center">
        <LogoStacked width={238} />
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/skyline.webp" alt="" className="absolute bottom-[29%] left-1/2 h-[30%] w-auto max-w-none -translate-x-[43%] opacity-80 mix-blend-multiply [mask-image:linear-gradient(transparent,#000_45%)]" />
      <svg viewBox="0 0 390 360" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 bottom-0 h-[42%] w-full">
        <path d="M0 14C60-6 130 14 200 44s130 40 190 30v286H0z" fill="#fff" />
        <path d="M0 22C60 2 130 22 200 52s130 40 190 30v278H0z" fill="#B41225" />
        <path d="M120 66c80-24 170-10 270 10v90H60z" fill="#D21B2E" />
        <path d="M0 62c70-26 140 0 210 34s120 40 180 26v238H0z" fill="#8F0E19" />
      </svg>
      <p className="absolute inset-x-8 bottom-[15%] text-center text-lg leading-relaxed text-white">
        Your favourite food,
        <br />
        delivered across
        <br />
        Islamabad &amp; Rawalpindi.
      </p>
      <div aria-hidden className="absolute inset-x-0 bottom-[6.5%] flex justify-center gap-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-[5px] w-11 overflow-hidden rounded-full bg-white/30">
            <span className="block h-full origin-left rounded-full bg-white" style={{ animation: `fill .7s linear ${i * 0.7}s both` }} />
          </span>
        ))}
      </div>
    </div>
  );
}
