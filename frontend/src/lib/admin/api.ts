"use client";

import { api, ApiError } from "../api";
import type { AdminCategory, AdminOrder, AdminOrderRow, AdminProduct, AdminProductRow, Dashboard, Me, Paged, Partner, Settings } from "./types";
import type { OrderStatus } from "../types";

/** Calls an admin endpoint. If the session has ended, goes back to the login page. */
async function call<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    return await api<T>(path, init);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && !path.startsWith("/api/auth/login")) {
      // Outside React here, so a full page load is the simplest way back to the login page.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/admin/login";
    }
    throw e;
  }
}

const json = (method: string, body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });

const q = (params: Record<string, string | number | undefined | null>) => {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v !== undefined && v !== null && v !== "" && sp.set(k, String(v)));
  const s = sp.toString();
  return s ? `?${s}` : "";
};

export const adminApi = {
  login: (email: string, password: string) => call<Me>("/api/auth/login", json("POST", { email, password, remember: true })),
  logout: () => call<void>("/api/auth/logout", json("POST")),
  me: () => call<Me>("/api/auth/me"),

  dashboard: () => call<Dashboard>("/api/admin/dashboard"),

  orders: (p: { status?: OrderStatus | ""; q?: string; page?: number }) => call<Paged<AdminOrderRow>>(`/api/admin/orders${q(p)}`),
  order: (id: number) => call<AdminOrder>(`/api/admin/orders/${id}`),
  setOrderStatus: (id: number, status: OrderStatus, password: string) =>
    call<void>(`/api/admin/orders/${id}/status`, json("PUT", { status, password })),

  categories: () => call<AdminCategory[]>("/api/admin/categories"),
  saveCategory: (id: number | null, body: Partial<AdminCategory>) =>
    call<{ id: number }>(id ? `/api/admin/categories/${id}` : "/api/admin/categories", json(id ? "PUT" : "POST", body)),
  deleteCategory: (id: number) => call<void>(`/api/admin/categories/${id}`, json("DELETE")),

  products: (p: { q?: string; categoryId?: number | ""; page?: number; pageSize?: number }) => call<Paged<AdminProductRow>>(`/api/admin/products${q(p)}`),
  product: (id: number) => call<AdminProduct>(`/api/admin/products/${id}`),
  saveProduct: (id: number | null, body: unknown) =>
    call<{ id: number }>(id ? `/api/admin/products/${id}` : "/api/admin/products", json(id ? "PUT" : "POST", body)),
  deleteProduct: (id: number) => call<{ deleted: boolean }>(`/api/admin/products/${id}`, json("DELETE")),
  uploadImages: async (id: number, files: File[]) => {
    const form = new FormData();
    files.forEach((f) => form.append("files", f));
    const res = await fetch(`/api/admin/products/${id}/images`, { method: "POST", body: form });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new ApiError(body.title ?? "Upload failed", res.status);
    }
    return res.json();
  },
  deleteImage: (id: number, imageId: number) => call<void>(`/api/admin/products/${id}/images/${imageId}`, json("DELETE")),
  reorderImages: (id: number, imageIds: number[]) => call<void>(`/api/admin/products/${id}/images/order`, json("PUT", { imageIds })),

  applySale: (productIds: number[], percentOff: number, endsAtUtc: string | null) =>
    call<{ updated: number }>("/api/admin/sales/apply", json("POST", { productIds, percentOff, endsAtUtc })),
  clearSale: (productIds: number[]) => call<{ updated: number }>("/api/admin/sales/clear", json("POST", { productIds })),

  settings: () => call<Settings>("/api/admin/settings"),
  saveSettings: (s: Settings) => call<void>("/api/admin/settings", json("PUT", s)),

  partners: () => call<Partner[]>("/api/admin/partners"),
  addPartner: (body: { fullName: string; email: string; password: string; role: string }) => call<void>("/api/admin/partners", json("POST", body)),
  resetPassword: (id: string, password: string) => call<void>(`/api/admin/partners/${id}/password`, json("PUT", { password })),
  removePartner: (id: string) => call<void>(`/api/admin/partners/${id}`, json("DELETE")),
};

export const money = (n: number) =>
  new Intl.NumberFormat("en-EG", { style: "currency", currency: "EGP", maximumFractionDigits: 0 }).format(n);

export const dateTime = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
