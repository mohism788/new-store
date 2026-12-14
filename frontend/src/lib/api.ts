import type { Category, CartQuote, OrderSummary, ProductDetail, ProductList, StoreInfo } from "./types";

/**
 * Small wrapper around fetch for the store API.
 * On the server we call the API directly; in the browser we call /api, which Next.js forwards (see next.config.ts).
 */
const base = typeof window === "undefined" ? (process.env.API_URL ?? "http://localhost:5080") : "";

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function api<T>(path: string, init?: RequestInit & { revalidate?: number }): Promise<T> {
  const { revalidate, ...rest } = init ?? {};
  const res = await fetch(base + path, {
    ...rest,
    headers: { "content-type": "application/json", ...rest.headers },
    // Catalog pages are cached for a short time so the store stays fast; admin changes show up within a minute.
    ...(typeof window === "undefined" && revalidate !== undefined ? { next: { revalidate } } : {}),
  });
  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = await res.json();
      message = body.title ?? message;
    } catch {}
    throw new ApiError(message, res.status);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

const qs = (params: Record<string, string | number | boolean | string[] | undefined | null>) => {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "" || v === false) continue;
    if (Array.isArray(v)) v.forEach((x) => sp.append(k, x));
    else sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
};

export type ProductParams = {
  lang: string;
  category?: string;
  q?: string;
  sale?: boolean;
  featured?: boolean;
  sizes?: string[];
  colors?: string[];
  minPrice?: string;
  maxPrice?: string;
  inStock?: boolean;
  sort?: string;
  page?: number;
  pageSize?: number;
};

export const storeApi = {
  info: () => api<StoreInfo>("/api/store/info", { revalidate: 60 }),
  categories: (lang: string) => api<Category[]>(`/api/categories${qs({ lang })}`, { revalidate: 60 }),
  products: (p: ProductParams) => api<ProductList>(`/api/products${qs(p)}`, { revalidate: 30 }),
  product: (slug: string, lang: string) => api<ProductDetail>(`/api/products/${encodeURIComponent(slug)}${qs({ lang })}`, { revalidate: 30 }),
  quote: (items: { variantId: number; quantity: number }[], lang: string) =>
    api<CartQuote>("/api/cart/quote", { method: "POST", body: JSON.stringify({ items, lang }) }),
  placeOrder: (body: unknown) =>
    api<{ number: string; total: number; redirectUrl: string | null }>("/api/orders", { method: "POST", body: JSON.stringify(body) }),
  order: (number: string, phone: string, lang: string) =>
    api<OrderSummary>(`/api/orders/${encodeURIComponent(number)}${qs({ phone, lang })}`),
};
