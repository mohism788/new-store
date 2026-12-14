import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/cn";

/** Current price, and the old price struck through when on sale. */
export function Price({
  price,
  salePrice,
  locale,
  className,
  size = "md",
}: {
  price: number;
  salePrice: number | null;
  locale: string;
  className?: string;
  size?: "md" | "lg";
}) {
  const onSale = salePrice !== null && salePrice < price;
  return (
    <span className={cn("num inline-flex flex-wrap items-baseline gap-x-2", size === "lg" ? "text-xl" : "text-[0.95rem]", className)}>
      <span className={cn("font-medium", onSale ? "text-sale" : "text-ink")}>{formatMoney(onSale ? salePrice! : price, locale)}</span>
      {onSale && (
        <s className={cn("text-ink-3", size === "lg" ? "text-base" : "text-sm")}>{formatMoney(price, locale)}</s>
      )}
    </span>
  );
}
