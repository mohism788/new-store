import { ChevronRight } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ProductGrid } from "@/components/store/ProductGrid";
import { ProductView } from "@/components/store/ProductView";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { Link } from "@/i18n/navigation";
import { ApiError, storeApi } from "@/lib/api";

async function load(slug: string, locale: string) {
  try {
    return await storeApi.product(slug, locale);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const p = await load(slug, locale);
  return { title: p.name, description: p.description.split("\n")[0], openGraph: { images: p.images.slice(0, 1) } };
}

export default async function ProductPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [product, info, t, tn] = await Promise.all([
    load(slug, locale),
    storeApi.info(),
    getTranslations("product"),
    getTranslations("nav"),
  ]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-6 md:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-sm text-ink-3">
        <Link href="/" className="hover:text-ink">{tn("home")}</Link>
        <ChevronRight size={14} strokeWidth={1.5} className="rtl:rotate-180" />
        <Link href={`/c/${product.categorySlug}`} className="hover:text-ink">{product.categoryName}</Link>
        <ChevronRight size={14} strokeWidth={1.5} className="rtl:rotate-180" />
        <span className="truncate text-ink-2" aria-current="page">{product.name}</span>
      </nav>

      <ProductView product={product} info={info} />

      {product.related.length > 0 && (
        <section className="mt-20">
          <SectionTitle title={t("related")} />
          <ProductGrid products={product.related} />
        </section>
      )}
    </div>
  );
}
