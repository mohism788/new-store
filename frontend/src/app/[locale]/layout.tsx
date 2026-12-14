import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AnnouncementBar } from "@/components/store/AnnouncementBar";
import { CartDrawer } from "@/components/store/CartDrawer";
import { FlyLayer } from "@/components/store/FlyLayer";
import { Footer } from "@/components/store/Footer";
import { Header } from "@/components/store/Header";
import { MotionProvider } from "@/components/ui/MotionProvider";
import { isRtl, routing } from "@/i18n/routing";
import { storeApi } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { fontVariables } from "../fonts";
import "../globals.css";


// Store pages are rendered when visited, not at build time, so the site builds (e.g. on Vercel) even when the API
// is asleep or not deployed yet. API answers are still cached for a short time (see `revalidate` in lib/api.ts).
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: { default: t("title"), template: `%s · ${t("title").split(" · ")[0]}` }, description: t("description") };
}

export default async function StoreLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [categories, info, t, tc] = await Promise.all([
    storeApi.categories(locale),
    storeApi.info(),
    getTranslations({ locale, namespace: "bar" }),
    getTranslations({ locale, namespace: "common" }),
  ]);

  const messages = [
    t("cod"),
    ...(info.freeShippingThreshold ? [t("freeShipping", { amount: formatMoney(info.freeShippingThreshold, locale) })] : []),
  ];

  return (
    <html lang={locale} dir={isRtl(locale) ? "rtl" : "ltr"} className={fontVariables}>
      <body className="min-h-dvh">
        <NextIntlClientProvider>
          <MotionProvider>
            <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:rounded-control focus:bg-card focus:px-4 focus:py-2">
              {tc("skip")}
            </a>
            <AnnouncementBar messages={messages} />
            <Header categories={categories} />
            <main id="main">{children}</main>
            <Footer categories={categories} />
            <CartDrawer info={info} />
            <FlyLayer />
          </MotionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
