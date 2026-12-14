"use client";

import { motion } from "motion/react";
import type { ProductCard as Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";

/** Responsive grid of product cards. Cards rise in gently, one after another, when the grid comes into view. */
export function ProductGrid({ products, columns = 4 }: { products: Product[]; columns?: 3 | 4 }) {
  return (
    <div
      className={
        columns === 4
          ? "grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4"
          : "grid grid-cols-2 gap-x-4 gap-y-9 md:gap-x-6 lg:grid-cols-3"
      }
    >
      {products.map((p, i) => (
        <motion.div
          key={p.id}
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "0px 0px -40px 0px" }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: (i % columns) * 0.08 }}
        >
          <ProductCard product={p} priority={i < 4} />
        </motion.div>
      ))}
    </div>
  );
}
