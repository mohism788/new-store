import { getTranslations } from "next-intl/server";
import { storeApi, type ProductParams } from "@/lib/api";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { Filters } from "./Filters";
import { ProductGrid } from "./ProductGrid";

export type SearchParams = Record<string, string | string[] | undefined>;

const list = (v: string | string[] | undefined) => (v === undefined ? undefined : Array.isArray(v) ? v : [v]);
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Reads filters from the URL (?sizes=M&colors=%23C9B9A6&sort=price-asc&page=2). */
export function parseFilters(sp: SearchParams): Omit<ProductParams, "lang"> {
  return {
    sizes: list(sp.sizes),
    colors: list(sp.colors),
    minPrice: one(sp.min),
    maxPrice: one(sp.max),
    inStock: one(sp.instock) === "1",
    sort: one(sp.sort),
    page: Number(one(sp.page)) || 1,
  };
}

/** A full product listing page: title, filters, grid and pages. Used by Shop, Category, Sale and Search. */
export async function Listing({
  locale,
  title,
  text,
  base,
  searchParams,
  path,
}: {
  locale: string;
  title: string;
  text?: string | null;
  base: Partial<ProductParams>;
  searchParams: SearchParams;
  /** URL of this page, used by the pager. */
  path: string;
}) {
  const t = await getTranslations("listing");
  const filters = parseFilters(searchParams);
  const data = await storeApi.products({ lang: locale, pageSize: 24, ...base, ...filters });
  const pages = Math.ceil(data.total / data.pageSize);

  const pageHref = (page: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(searchParams)) {
      if (k === "page" || v === undefined) continue;
      (Array.isArray(v) ? v : [v]).forEach((x) => sp.append(k, x));
    }
    if (page > 1) sp.set("page", String(page));
    const s = sp.toString();
    return s ? `${path}?${s}` : path;
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-10 pt-8 md:px-8 md:pt-12">
      <header className="mb-8 max-w-2xl">
        <h1 className="display text-[2.8rem] md:text-[4rem]">{title}</h1>
        {text && <p className="mt-4 text-lg text-ink-2">{text}</p>}
      </header>

      <Filters facets={data.facets} total={data.total}>
        {data.items.length === 0 ? (
          <div className="rounded-panel border border-dashed border-line-strong px-6 py-16 text-center">
            <p className="text-lg">{t("empty")}</p>
            <p className="mt-2 text-ink-2">{t("emptyText")}</p>
          </div>
        ) : (
          <ProductGrid products={data.items} columns={3} />
        )}

        {pages > 1 && (
          <nav className="mt-14 flex items-center justify-center gap-2" aria-label={t("page", { page: data.page, pages })}>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link
                key={n}
                href={pageHref(n)}
                aria-current={n === data.page ? "page" : undefined}
                className={cn(
                  "num grid size-11 place-items-center rounded-control text-[0.95rem] transition-colors duration-150",
                  n === data.page ? "bg-ink text-page" : "text-ink-2 hover:bg-raised hover:text-ink",
                )}
              >
                {n}
              </Link>
            ))}
          </nav>
        )}
      </Filters>
    </div>
  );
}
