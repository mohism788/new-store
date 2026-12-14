"use client";

import { Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import { ProductGrid } from "@/components/store/ProductGrid";
import { buttonClass } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { useHydrated } from "@/stores/useHydrated";
import { useWishlist } from "@/stores/wishlist";

export default function WishlistPage() {
  const t = useTranslations("wishlist");
  const tc = useTranslations("cart");
  const hydrated = useHydrated();
  const items = useWishlist((s) => s.items);

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-8 md:px-8 md:pt-12">
      <h1 className="display text-[2.8rem] md:text-[4rem]">{t("title")}</h1>
      <div className="mt-8">
        {!hydrated ? null : items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-panel border border-dashed border-line-strong px-6 py-20 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-raised text-ink-3"><Heart size={26} strokeWidth={1.5} /></span>
            <p className="text-lg">{t("empty")}</p>
            <p className="text-ink-2">{t("emptyText")}</p>
            <Link href="/shop" className={buttonClass("primary", "lg", "mt-4")}>{tc("continue")}</Link>
          </div>
        ) : (
          <ProductGrid products={items} />
        )}
      </div>
    </div>
  );
}
