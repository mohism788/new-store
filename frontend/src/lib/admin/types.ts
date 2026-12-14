import type { OrderStatus, OrderSummary } from "../types";

export type Paged<T> = { items: T[]; total: number; page: number; pageSize: number; pages: number };

export type Me = { id: string; email: string; fullName: string; roles: string[] };

export type AdminCategory = {
  id: number; slug: string; nameEn: string; nameAr: string; descriptionEn: string | null; descriptionAr: string | null;
  imageUrl: string | null; sortOrder: number; isActive: boolean; productCount: number;
};

export type AdminProductRow = {
  id: number; slug: string; nameEn: string; categoryName: string; price: number; salePrice: number | null;
  totalStock: number; isActive: boolean; isFeatured: boolean; imageUrl: string | null;
};

export type AdminVariant = { id: number | null; size: string; colorNameEn: string; colorNameAr: string; colorHex: string; sku: string | null; stock: number };
export type AdminImage = { id: number; url: string; sortOrder: number };

export type AdminProduct = {
  id: number; slug: string; nameEn: string; nameAr: string; descriptionEn: string; descriptionAr: string;
  price: number; salePrice: number | null; saleEndsAtUtc: string | null; categoryId: number; isActive: boolean; isFeatured: boolean;
  images: AdminImage[]; variants: AdminVariant[];
};

export type AdminOrderRow = { id: number; number: string; customerName: string; phone: string; governorate: string; itemCount: number; total: number; status: OrderStatus; createdAtUtc: string };
export type AdminOrder = { id: number; email: string | null; notes: string | null; locale: string; paymentStatus: "Pending" | "Paid" | "Refunded"; updatedAtUtc: string; summary: OrderSummary };

export type Dashboard = {
  newOrders: number; ordersToday: number; salesToday: number; salesLast30Days: number; ordersLast30Days: number;
  last14Days: { day: string; orders: number; sales: number }[];
  latestOrders: AdminOrderRow[];
  lowStock: { productId: number; name: string; size: string; color: string; stock: number }[];
};

export type Settings = { shippingFee: number; freeShippingThreshold: number | null; currency: string };
export type Partner = { id: string; email: string; fullName: string; role: "Owner" | "Partner"; createdAtUtc: string };
