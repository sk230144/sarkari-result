"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";

const LINKS = [
  { href: "/jobs", label: "Jobs" },
  { href: "/resources", label: "Resources" },
  { href: "/ai-copilot", label: "AI Copilot", highlight: true },
];

/** Top-level header links. The page you're on is left out; the other two always show. */
export function HeaderNav({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  const links = LINKS.filter((l) => !(pathname === l.href || pathname.startsWith(`${l.href}/`)));

  return (
    <nav className={`flex items-center gap-4 text-[13px] font-medium text-[var(--color-c-text-dim)] max-[359px]:gap-2.5 max-[359px]:text-[12px] sm:gap-7 sm:text-sm ${className}`}>
      {links.map((l) =>
        l.highlight ? (
          <Link
            key={l.href}
            href={l.href}
            className="flex items-center gap-1.5 whitespace-nowrap text-[var(--color-c-text)] transition-colors hover:text-[var(--color-c-green)]"
          >
            {/* Icon and dot from sm up: on a phone the top bar only fits the words. */}
            <Sparkles className="hidden h-4 w-4 text-[var(--color-c-green)] sm:block" />
            <span>{l.label}</span>
            <span className="hidden h-2 w-2 animate-pulse rounded-full bg-[var(--color-c-green)] sm:block" />
          </Link>
        ) : (
          <Link key={l.href} href={l.href} className="whitespace-nowrap transition-colors hover:text-[var(--color-c-text)]">
            {l.label}
          </Link>
        ),
      )}
    </nav>
  );
}
