"use client";

import { useTranslations } from "next-intl";
import { useCart } from "@/stores/cart";
import { useUi } from "@/stores/ui";
import type { Variant } from "./types";

type Product = { id: number; slug: string; name: string; price: number; salePrice: number | null; images: string[] };

/**
 * Adds a variant to the bag with the full feedback: the product image flies to the bag icon,
 * the icon gives a small nudge, and a short confirmation appears.
 */
export function useAddToCart() {
  const add = useCart((s) => s.add);
  const fly = useUi((s) => s.fly);
  const showToast = useUi((s) => s.showToast);
  const t = useTranslations("product");

  return (product: Product, variant: Variant, quantity = 1, fromEl?: HTMLElement | null, options?: { quiet?: boolean }) => {
    const image = product.images[0] ?? null;
    add(
      {
        variantId: variant.id,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        size: variant.size,
        colorName: variant.colorName,
        colorHex: variant.colorHex,
        image,
        price: product.salePrice ?? product.price,
        originalPrice: product.salePrice ? product.price : null,
        maxQuantity: variant.stock,
      },
      quantity,
    );
    if (fromEl && image) fly(image, fromEl.getBoundingClientRect());
    if (!options?.quiet) showToast({ name: product.name, detail: `${t("size")} ${variant.size} · ${variant.colorName}`, image });
  };
}
