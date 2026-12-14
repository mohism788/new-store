// Shapes returned by the ASP.NET Core API (backend/src/Store.Application/**/…Dtos.cs).

export type Category = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  productCount: number;
};

export type Color = { name: string; hex: string };

export type Variant = { id: number; size: string; colorName: string; colorHex: string; stock: number };

export type ProductCard = {
  id: number;
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  price: number;
  salePrice: number | null;
  images: string[];
  colors: Color[];
  variants: Variant[];
  inStock: boolean;
  isNew: boolean;
};

export type ProductDetail = Omit<ProductCard, "colors" | "inStock" | "isNew"> & {
  description: string;
  saleEndsAtUtc: string | null;
  related: ProductCard[];
};

export type Facets = { sizes: string[]; colors: Color[]; minPrice: number; maxPrice: number };

export type ProductList = { items: ProductCard[]; total: number; page: number; pageSize: number; facets: Facets };

export type StoreInfo = { currency: string; shippingFee: number; freeShippingThreshold: number | null };

export type QuoteLine = {
  variantId: number;
  productId: number;
  slug: string;
  name: string;
  size: string;
  colorName: string;
  colorHex: string;
  imageUrl: string | null;
  unitPrice: number;
  originalPrice: number | null;
  quantity: number;
  available: number;
  lineTotal: number;
};

export type CartQuote = {
  lines: QuoteLine[];
  subtotal: number;
  shippingFee: number;
  total: number;
  freeShippingThreshold: number | null;
  currency: string;
};

export type OrderStatus = "New" | "Confirmed" | "Shipped" | "Delivered" | "Cancelled";

export type OrderSummary = {
  number: string;
  status: OrderStatus;
  paymentMethod: "CashOnDelivery";
  customerName: string;
  phone: string;
  governorate: string;
  city: string;
  addressLine: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  createdAtUtc: string;
  items: { name: string; size: string; colorName: string; imageUrl: string | null; unitPrice: number; quantity: number; lineTotal: number }[];
};
