import { UtensilsCrossed, type LucideIcon } from "lucide-react";

/** Photo with a neat placeholder when there is none. Give it a width and height through className. */
export function FoodImage({
  src,
  alt,
  icon: Icon = UtensilsCrossed,
  className = "",
  iconSize = 28,
  rounded = "rounded-xl",
  eager = false,
}: {
  src?: string | null;
  alt: string;
  icon?: LucideIcon;
  className?: string;
  iconSize?: number;
  rounded?: string;
  /** For the big photo at the top of a page. */
  eager?: boolean;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" className={`${rounded} bg-mist object-cover ${className}`} />;
  }
  return (
    <div role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true} className={`${rounded} flex items-center justify-center bg-gradient-to-br from-red-soft to-red-light text-red/60 ${className}`}>
      <Icon size={iconSize} strokeWidth={1.6} aria-hidden />
    </div>
  );
}
