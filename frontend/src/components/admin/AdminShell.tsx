"use client";

import { BadgePercent, ExternalLink, FolderTree, LayoutDashboard, LogOut, Menu, Package, Settings, ShoppingCart, Users, X } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { adminApi } from "@/lib/admin/api";
import type { Me } from "@/lib/admin/types";
import { cn } from "@/lib/cn";
import { Logo } from "../ui/Logo";
import { NoticeProvider, Spinner } from "./ui";

const MeContext = createContext<Me | null>(null);
export const useMe = () => useContext(MeContext);

const nav = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/sales", label: "Sales", icon: BadgePercent },
  { href: "/admin/settings", label: "Delivery", icon: Settings },
  { href: "/admin/partners", label: "Partners", icon: Users, ownerOnly: true },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    adminApi.me().then(setMe).catch(() => router.replace("/admin/login"));
  }, [router]);

  if (!me) return <Spinner />;
  const isOwner = me.roles.includes("Owner");
  const isActive = (href: string) => (href === "/admin" ? pathname === href : pathname.startsWith(href));

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Link href="/admin"><Logo /></Link>
      </div>
      <nav className="flex-1 px-3 py-2" onClick={() => setMenuOpen(false)}>
        <ul className="space-y-0.5">
          {nav.filter((n) => !n.ownerOnly || isOwner).map((n) => (
            <li key={n.href} className="relative">
              {isActive(n.href) && (
                <motion.span layoutId="admin-nav" className="absolute inset-0 rounded-control bg-card shadow-soft ring-1 ring-line" transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} />
              )}
              <Link
                href={n.href}
                className={cn("relative flex h-10 items-center gap-3 rounded-control px-3 text-[0.95rem] transition-colors", isActive(n.href) ? "text-ink" : "text-ink-2 hover:text-ink")}
              >
                <n.icon size={18} strokeWidth={1.5} className={isActive(n.href) ? "text-accent" : "text-ink-3"} />
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="border-t border-line p-3">
        <a href="/en" target="_blank" className="flex h-10 items-center gap-3 rounded-control px-3 text-[0.95rem] text-ink-2 hover:bg-card hover:text-ink">
          <ExternalLink size={18} strokeWidth={1.5} className="text-ink-3" /> View store
        </a>
        <div className="mt-2 flex items-center justify-between gap-2 px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-[0.92rem]">{me.fullName}</p>
            <p className="truncate text-sm text-ink-3">{isOwner ? "Owner" : "Partner"}</p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await adminApi.logout();
              router.replace("/admin/login");
            }}
            className="grid size-10 shrink-0 place-items-center rounded-control text-ink-3 hover:bg-card hover:text-ink"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={18} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <MeContext.Provider value={me}>
      <NoticeProvider>
        <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
          <aside className="sticky top-0 hidden h-dvh border-r border-line bg-raised/50 lg:block">{sidebar}</aside>

          <div className="flex h-14 items-center gap-2 border-b border-line px-3 lg:hidden">
            <button type="button" onClick={() => setMenuOpen(true)} className="grid size-11 place-items-center rounded-control hover:bg-raised" aria-label="Menu">
              <Menu size={22} strokeWidth={1.5} />
            </button>
            <Logo />
          </div>
          {menuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <div className="absolute inset-0 bg-ink/25" onClick={() => setMenuOpen(false)} />
              <aside className="absolute inset-y-0 left-0 w-72 bg-page">
                <button type="button" onClick={() => setMenuOpen(false)} className="absolute right-3 top-3 grid size-10 place-items-center rounded-control hover:bg-raised" aria-label="Close">
                  <X size={20} strokeWidth={1.5} />
                </button>
                {sidebar}
              </aside>
            </div>
          )}

          <main className="min-w-0 px-4 py-8 md:px-8 lg:px-10">
            <div className="mx-auto max-w-[1280px]">{children}</div>
          </main>
        </div>
      </NoticeProvider>
    </MeContext.Provider>
  );
}
