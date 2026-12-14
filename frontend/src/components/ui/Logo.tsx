import { brand } from "@/config/brand";

/**
 * Placeholder logo: the brand name set in the headline serif.
 * Swap this for the real logo file once it exists.
 */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`display inline-block text-[1.9rem] leading-none text-ink ${className}`} dir="ltr" lang="en">
      {brand.name}
    </span>
  );
}
