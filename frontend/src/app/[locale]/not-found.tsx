import { getTranslations } from "next-intl/server";
import { buttonClass } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("common");
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center">
      <h1 className="display text-[2.8rem]">{t("notFound")}</h1>
      <p className="mt-4 text-ink-2">{t("notFoundText")}</p>
      <Link href="/shop" className={buttonClass("primary", "lg", "mt-8")}>{t("backHome")}</Link>
    </div>
  );
}
