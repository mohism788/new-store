"use client";

import { Heart, Menu, Search, ShoppingBag, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { Category } from "@/lib/types";
import { cartCount, useCart } from "@/stores/cart";
import { useUi } from "@/stores/ui";
import { useHydrated } from "@/stores/useHydrated";
import { useWishlist } from "@/stores/wishlist";
import { Logo } from "../ui/Logo";

const ease = [0.22, 1, 0.36, 1] as const;

export function Header({ categories }: { categories: Category[] }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    // Slides away while reading down the page, comes back as soon as the visitor scrolls up.
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      if (Math.abs(y - last) > 6) {
        setHidden(y > last && y > 240);
        last = y;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close panels when the page changes (adjusting state during render, as React recommends).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenuOpen(false);
    setSearchOpen(false);
  }

  const links = [
    { href: "/shop", label: t("shop") },
    ...categories.map((c) => ({ href: `/c/${c.slug}`, label: c.name })),
    { href: "/sale", label: t("sale"), sale: true },
  ];

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-[background-color,border-color,transform] duration-500 ease-soft",
        scrolled ? "border-line bg-page/92 backdrop-blur-md" : "border-transparent bg-page",
        hidden && !menuOpen && !searchOpen && "-translate-y-full",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-2 px-4 md:h-[72px] md:px-8">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="-ms-2 grid size-11 place-items-center rounded-control text-ink hover:bg-raised lg:hidden"
          aria-label={t("menu")}
        >
          <Menu size={22} strokeWidth={1.5} />
        </button>

        <Link href="/" className="me-auto rounded-md lg:me-8" aria-label={t("home")}>
          <Logo />
        </Link>

        <nav className="hidden flex-1 lg:block" aria-label={t("categories")}>
          <ul className="flex items-center gap-1">
            {links.map((l) => {
              const active = pathname === l.href || (l.href !== "/shop" && pathname.startsWith(l.href));
              return (
                <li key={l.href} className="relative">
                  <Link
                    href={l.href}
                    className={cn(
                      "block rounded-control px-3 py-2 text-[0.95rem] transition-colors duration-150",
                      l.sale ? "text-sale hover:text-sale" : active ? "text-ink" : "text-ink-2 hover:text-ink",
                    )}
                  >
                    {l.label}
                  </Link>
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute inset-x-3 bottom-0.5 h-px bg-ink"
                      transition={{ duration: 0.45, ease }}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setSearchOpen((o) => !o)}
            className="grid size-11 place-items-center rounded-control text-ink hover:bg-raised"
            aria-label={t("search")}
            aria-expanded={searchOpen}
          >
            <Search size={20} strokeWidth={1.5} />
          </button>
          <LanguageSwitch className="hidden sm:inline-flex" />
          <WishlistLink />
          <BagButton />
        </div>
      </div>

      <AnimatePresence>{searchOpen && <SearchPanel onClose={() => setSearchOpen(false)} />}</AnimatePresence>
      <AnimatePresence>{menuOpen && <MobileMenu links={links} categories={categories} onClose={() => setMenuOpen(false)} />}</AnimatePresence>
    </header>
  );
}

function LanguageSwitch({ className }: { className?: string }) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const other = locale === "ar" ? "en" : "ar";
  return (
    <button
      type="button"
      // Keep filters and search terms when switching language.
      onClick={() => router.replace(`${pathname}${window.location.search}`, { locale: other, scroll: false })}
      className={cn("h-11 items-center rounded-control px-3 text-[0.92rem] text-ink-2 hover:bg-raised hover:text-ink", className)}
      lang={other}
    >
      {t("language")}
    </button>
  );
}

function WishlistLink() {
  const t = useTranslations("nav");
  const hydrated = useHydrated();
  const count = useWishlist((s) => s.items.length);
  return (
    <Link href="/wishlist" className="relative hidden size-11 place-items-center rounded-control text-ink hover:bg-raised sm:grid" aria-label={t("wishlist")}>
      <Heart size={20} strokeWidth={1.5} />
      {hydrated && count > 0 && <span className="absolute end-2 top-2 size-2 rounded-full bg-sale" />}
    </Link>
  );
}

function BagButton() {
  const t = useTranslations("nav");
  const hydrated = useHydrated();
  const count = useCart((s) => cartCount(s.lines));
  const setCartOpen = useUi((s) => s.setCartOpen);
  const pulse = useUi((s) => s.bagPulse);

  return (
    <button
      type="button"
      data-bag-target
      onClick={() => setCartOpen(true)}
      className="relative grid size-11 place-items-center rounded-control text-ink hover:bg-raised"
      aria-label={`${t("cart")}${hydrated && count ? ` (${count})` : ""}`}
    >
      {/* key changes when something lands, replaying the small nudge */}
      <span key={pulse} className={pulse ? "animate-nudge" : undefined}>
        <ShoppingBag size={20} strokeWidth={1.5} />
      </span>
      <AnimatePresence>
        {hydrated && count > 0 && (
          <motion.span
            key={count}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{ duration: 0.3, ease }}
            className="num absolute end-1 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[0.68rem] font-medium leading-none text-white"
          >
            {count}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

function SearchPanel({ onClose }: { onClose: () => void }) {
  const t = useTranslations("nav");
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.2, ease }}
      className="absolute inset-x-0 top-full border-b border-line bg-page"
    >
      <form
        role="search"
        className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-5 md:px-8"
        onSubmit={(e) => {
          e.preventDefault();
          const q = input.current?.value.trim();
          if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
        }}
      >
        <Search size={20} strokeWidth={1.5} className="shrink-0 text-ink-3" />
        <input
          ref={input}
          type="search"
          name="q"
          placeholder={t("searchPlaceholder")}
          aria-label={t("search")}
          className="h-12 flex-1 bg-transparent text-lg text-ink outline-none placeholder:text-ink-3"
        />
        <button type="button" onClick={onClose} className="grid size-11 place-items-center rounded-control text-ink-2 hover:bg-raised" aria-label={t("close")}>
          <X size={20} strokeWidth={1.5} />
        </button>
      </form>
    </motion.div>
  );
}

function MobileMenu({
  links,
  categories,
  onClose,
}: {
  links: { href: string; label: string; sale?: boolean }[];
  categories: Category[];
  onClose: () => void;
}) {
  const t = useTranslations("nav");
  const rtl = useLocale() === "ar";
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);
  const images = new Map(categories.map((c) => [`/c/${c.slug}`, c.imageUrl]));

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <motion.div
        className="absolute inset-0 bg-ink/25"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.aside
        initial={{ x: rtl ? "100%" : "-100%" }}
        animate={{ x: 0 }}
        exit={{ x: rtl ? "100%" : "-100%" }}
        transition={{ duration: 0.4, ease }}
        className="absolute inset-y-0 start-0 flex w-[86%] max-w-sm flex-col bg-page"
        role="dialog"
        aria-modal="true"
        aria-label={t("menu")}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <Logo />
          <button type="button" onClick={onClose} className="grid size-11 place-items-center rounded-control hover:bg-raised" aria-label={t("close")}>
            <X size={22} strokeWidth={1.5} />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-2 py-3">
          {links.map((l, i) => (
            <motion.div
              key={l.href}
              initial={{ opacity: 0, x: rtl ? 12 : -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35, ease, delay: 0.08 + i * 0.04 }}
            >
              <Link
                href={l.href}
                className={cn("flex h-14 items-center gap-3 rounded-control px-3 text-[1.05rem] hover:bg-raised", l.sale && "text-sale")}
              >
                {images.get(l.href) ? (
                  <img src={images.get(l.href)!} alt="" className="size-10 rounded-lg bg-raised object-cover" />
                ) : (
                  <span className="size-10" />
                )}
                {l.label}
              </Link>
            </motion.div>
          ))}
        </nav>
        <div className="flex items-center justify-between border-t border-line p-3">
          <Link href="/wishlist" className="flex h-11 items-center gap-2 rounded-control px-3 hover:bg-raised">
            <Heart size={18} strokeWidth={1.5} /> {t("wishlist")}
          </Link>
          <LanguageSwitch className="inline-flex" />
        </div>
      </motion.aside>
    </div>
  );
}
