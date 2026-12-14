import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

/** Quiet text link with an arrow that steps forward and an underline that grows on hover. */
export function ArrowLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2 text-[0.98rem] text-ink", className)}>
      <span className="relative">
        {children}
        <span className="absolute inset-x-0 -bottom-0.5 h-px origin-[var(--o,left)] scale-x-0 bg-current transition-transform duration-300 ease-soft group-hover:scale-x-100 rtl:[--o:right]" />
      </span>
      <ArrowRight size={16} strokeWidth={1.5} className="transition-transform duration-300 ease-soft group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
    </Link>
  );
}
