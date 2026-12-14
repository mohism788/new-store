import { getLocale, getTranslations } from "next-intl/server";
import { brand } from "@/config/brand";
import { Link } from "@/i18n/navigation";
import type { Category } from "@/lib/types";

const link = "text-white/75 transition-colors duration-150 hover:text-white";

/** Dark footer that closes the page with the brand name set very large. */
export async function Footer({ categories }: { categories: Category[] }) {
  const t = await getTranslations("footer");
  const tn = await getTranslations("nav");
  const locale = await getLocale();

  return (
    <footer className="mt-28 bg-ink text-white">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-4 pb-10 pt-16 md:grid-cols-[1.6fr_1fr_1fr] md:px-8 md:pt-20">
        <div>
          <p className="display max-w-sm text-[2rem] md:text-[2.4rem]">{brand.tagline[locale as "en" | "ar"]}</p>
          <p className="mt-6 text-sm text-white/55">{t("payment")}</p>
        </div>
        <div>
          <h2 className="mb-5 text-sm text-white/55">{t("shop")}</h2>
          <ul className="space-y-3">
            <li><Link href="/shop" className={link}>{tn("shop")}</Link></li>
            {categories.map((c) => (
              <li key={c.id}><Link href={`/c/${c.slug}`} className={link}>{c.name}</Link></li>
            ))}
            <li><Link href="/sale" className={link}>{tn("sale")}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-5 text-sm text-white/55">{t("contact")}</h2>
          <ul className="space-y-3">
            <li><a href={`tel:${brand.contact.phone.replace(/\s/g, "")}`} className={`num ${link}`} dir="ltr">{brand.contact.phone}</a></li>
            <li><a href={`mailto:${brand.contact.email}`} className={link}>{brand.contact.email}</a></li>
            <li><a href={brand.contact.instagram} className={link} rel="noreferrer" target="_blank">Instagram</a></li>
          </ul>
        </div>
      </div>
      <div className="mx-auto max-w-[1440px] overflow-hidden px-4 md:px-8">
        <p aria-hidden className="display select-none text-center text-[27vw] leading-[0.95] tracking-[-0.03em] text-white/95 xl:text-[22rem]" lang="en" dir="ltr">
          {brand.name}
        </p>
      </div>
      <div className="border-t border-white/10">
        <p className="num mx-auto max-w-[1440px] px-4 py-6 text-sm text-white/55 md:px-8">
          {t("rights", { year: new Date().getFullYear(), name: brand.name })}
        </p>
      </div>
    </footer>
  );
}
