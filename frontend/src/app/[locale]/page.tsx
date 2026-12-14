import { getTranslations, setRequestLocale } from "next-intl/server";
import { CategoryList } from "@/components/store/CategoryList";
import { FabricFeature } from "@/components/store/FabricFeature";
import { Hero } from "@/components/store/Hero";
import { Marquee } from "@/components/store/Marquee";
import { ProductGrid } from "@/components/store/ProductGrid";
import { ArrowLink } from "@/components/ui/ArrowLink";
import { Reveal } from "@/components/ui/Reveal";
import { Rule } from "@/components/ui/RevealLines";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { storeApi } from "@/lib/api";
import { formatMoney } from "@/lib/format";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");

  const [featured, latest, sale, categories, info] = await Promise.all([
    storeApi.products({ lang: locale, featured: true, pageSize: 6 }),
    storeApi.products({ lang: locale, pageSize: 8 }),
    storeApi.products({ lang: locale, sale: true, pageSize: 4 }),
    storeApi.categories(locale),
    storeApi.info(),
  ]);

  const marquee = [
    t("marqueeCod"),
    ...(info.freeShippingThreshold ? [t("marqueeShip", { amount: formatMoney(info.freeShippingThreshold, locale) })] : []),
    ...categories.map((c) => c.name),
    t("marqueeFamily"),
  ];

  // Two fabric close-ups (the second photo of a product) for the editorial block.
  // Patterned fabrics read best up close, so those go first.
  const closeUps = [...featured.items, ...latest.items, ...sale.items]
    .filter((p, i, all) => p.images[1] && all.findIndex((x) => x.id === p.id) === i)
    .sort((a, b) => Number(/plaid|check|dot|star/.test(b.slug)) - Number(/plaid|check|dot|star/.test(a.slug)))
    .map((p) => p.images[1]);
  const fabricImages: [string, string] | null = closeUps.length >= 2 ? [closeUps[0], closeUps[2] ?? closeUps[1]] : null;

  const promises = [
    { title: t("promiseCodTitle"), text: t("promiseCodText") },
    ...(info.freeShippingThreshold
      ? [{
          title: t("promiseShipTitle", { amount: formatMoney(info.freeShippingThreshold, locale) }),
          text: t("promiseShipText", { fee: formatMoney(info.shippingFee, locale) }),
        }]
      : []),
    { title: t("promiseSizeTitle"), text: t("promiseSizeText") },
  ];

  return (
    <>
      <Hero products={featured.items} />

      <Marquee items={marquee} />

      <section className="mx-auto max-w-[1440px] px-4 py-20 md:px-8 md:py-28">
        <SectionTitle index="01" title={t("categoriesTitle")} text={t("categoriesText")} />
        <CategoryList categories={categories} />
      </section>

      <section className="mx-auto max-w-[1440px] px-4 py-12 md:px-8 md:py-16">
        <SectionTitle index="02" title={t("newTitle")} action={<ArrowLink href="/shop">{t("viewAll")}</ArrowLink>} />
        <ProductGrid products={latest.items} />
      </section>

      {fabricImages && (
        <FabricFeature
          kicker={t("fabricKicker")}
          title={t("fabricTitle")}
          text={t("fabricText")}
          cta={t("fabricCta")}
          href="/c/pajama-sets"
          images={fabricImages}
        />
      )}

      {sale.items.length > 0 && (
        <section className="bg-raised">
          <div className="mx-auto max-w-[1440px] px-4 py-20 md:px-8 md:py-28">
            <SectionTitle index="03" title={t("saleTitle")} text={t("saleText")} action={<ArrowLink href="/sale">{t("viewAll")}</ArrowLink>} />
            <ProductGrid products={sale.items} />
          </div>
        </section>
      )}

      <section className="mx-auto max-w-[1440px] px-4 pt-20 md:px-8 md:pt-28">
        <div className="grid gap-10 md:grid-cols-3 md:gap-8">
          {promises.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.08}>
              <Rule />
              <p className="num mt-6 text-sm text-ink-3">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="display num mt-3 text-[1.9rem]">{p.title}</h3>
              <p className="num mt-3 max-w-sm text-ink-2">{p.text}</p>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
