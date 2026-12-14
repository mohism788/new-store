import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Listing, type SearchParams } from "@/components/store/Listing";
import { storeApi } from "@/lib/api";

async function getCategory(slug: string, locale: string) {
  const categories = await storeApi.categories(locale);
  return categories.find((c) => c.slug === slug);
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const category = await getCategory(slug, locale);
  return { title: category?.name, description: category?.description };
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<SearchParams> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const category = await getCategory(slug, locale);
  if (!category) notFound();
  return (
    <Listing
      locale={locale}
      title={category.name}
      text={category.description}
      base={{ category: slug }}
      searchParams={await searchParams}
      path={`/c/${slug}`}
    />
  );
}
