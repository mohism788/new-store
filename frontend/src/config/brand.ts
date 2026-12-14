/**
 * Everything that names the brand lives here.
 * When the real name and logo are decided, change this file (and src/components/ui/Logo.tsx).
 */
export const brand = {
  name: "Softly",
  /** Short line used in the page title and footer. */
  tagline: {
    en: "Sleepwear and loungewear for the whole family",
    ar: "ملابس نوم وبيت للعيلة كلها",
  },
  orderPrefix: "SF",
  contact: {
    phone: "+20 100 000 0000",
    email: "hello@softly.example",
    instagram: "https://instagram.com/",
  },
} as const;
