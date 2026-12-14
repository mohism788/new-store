/** Formats money the same way everywhere: whole pounds, Western digits, e.g. "EGP 1,450" or "1,450 ج.م.". */
export function formatMoney(amount: number, locale: string, currency = "EGP") {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG", {
    style: "currency",
    currency,
    numberingSystem: "latn",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    day: "numeric",
    month: "long",
    numberingSystem: "latn",
  }).format(new Date(iso));
}

export const percentOff = (price: number, sale: number) => Math.round((1 - sale / price) * 100);
