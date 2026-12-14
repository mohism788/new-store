import type { Metadata } from "next";
import { MotionProvider } from "@/components/ui/MotionProvider";
import { brand } from "@/config/brand";
import { fontVariables } from "../fonts";
import "../globals.css";


export const metadata: Metadata = {
  title: { default: `Admin · ${brand.name}`, template: `%s · Admin · ${brand.name}` },
  robots: { index: false, follow: false },
};

/** The admin panel has its own page shell: English, left to right, not indexed by search engines. */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={fontVariables}>
      <body className="min-h-dvh">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
