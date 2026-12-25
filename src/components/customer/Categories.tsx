import Link from "next/link";
import { CATEGORIES, categoryImage } from "@/lib/categories";

const More = ({ className }: { className: string }) => (
  <span aria-hidden className={`flex items-center justify-center gap-1 rounded-full bg-red-light ${className}`}>
    {[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-red md:h-2 md:w-2" />)}
  </span>
);

const ALL = [
  ...CATEGORIES.map((c) => ({ key: c.key, label: c.label, href: `/customer/restaurants?cat=${c.key}`, image: categoryImage(c.key) as string | null })),
  { key: "more", label: "More", href: "/customer/restaurants", image: null },
];

/** Food categories: a 4-column grid on phones, one long white card on desktop. */
export function Categories() {
  return (
    <section aria-label="Categories" className="grid grid-cols-4 gap-x-3 gap-y-4 md:grid-cols-8 md:gap-0 md:divide-x md:divide-line md:overflow-hidden md:rounded-3xl md:bg-white md:shadow-card">
      {ALL.map((c) => (
        <Link key={c.key} href={c.href} className="group flex flex-col items-center gap-2 rounded-2xl text-center md:gap-3 md:rounded-none md:py-6 md:transition md:hover:bg-red-soft">
          <span className="flex aspect-square w-full max-w-[84px] items-center justify-center rounded-[20px] bg-[#FAF9F7] md:h-[80px] md:w-auto md:max-w-none md:bg-transparent">
            {c.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.image} alt="" className="h-[82%] w-[82%] object-contain transition group-hover:scale-105 md:h-[80px] md:w-[98px]" />
            ) : (
              <More className="h-[58%] w-[58%] md:h-16 md:w-16" />
            )}
          </span>
          <span className="text-[13px] font-medium group-hover:text-red md:text-base md:font-semibold">{c.label}</span>
        </Link>
      ))}
    </section>
  );
}
