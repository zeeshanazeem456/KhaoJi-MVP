import { UtensilsCrossed, type LucideIcon } from "lucide-react";

/**
 * Photo with a graceful placeholder. Always give it a sized parent or className with width/height.
 */
export function FoodImage({
  src,
  alt,
  icon: Icon = UtensilsCrossed,
  className = "",
  iconSize = 28,
  rounded = "rounded-xl",
}: {
  src?: string | null;
  alt: string;
  icon?: LucideIcon;
  className?: string;
  iconSize?: number;
  rounded?: string;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading="lazy" className={`${rounded} bg-mist object-cover ${className}`} />;
  }
  return (
    <div role="img" aria-label={alt} className={`${rounded} flex items-center justify-center bg-gradient-to-br from-red-soft to-red-light text-red/70 ${className}`}>
      <Icon size={iconSize} strokeWidth={1.6} aria-hidden />
    </div>
  );
}
