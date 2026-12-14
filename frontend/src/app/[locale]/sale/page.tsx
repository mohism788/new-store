import { getTranslations, setRequestLocale } from "next-intl/server";
import { Listing, type SearchParams } from "@/components/store/Listing";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "listing" });
  return { title: t("saleTitle") };
}

export default async function SalePage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SearchParams> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("listing");
  return <Listing locale={locale} title={t("saleTitle")} text={t("saleText")} base={{ sale: true }} searchParams={await searchParams} path="/sale" />;
}
