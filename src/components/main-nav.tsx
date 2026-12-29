"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [
  { href: "/", label: "Opportunities" },
  { href: "/tracker", label: "Tracker" },
] as const;

export function MainNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex self-stretch text-sm font-medium">
      {PAGES.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className="flex items-center px-2.5 text-band-muted underline-offset-8 outline-none transition-colors hover:text-band-foreground focus-visible:ring-3 focus-visible:ring-marigold focus-visible:ring-inset aria-[current=page]:text-band-foreground aria-[current=page]:underline aria-[current=page]:decoration-marigold aria-[current=page]:decoration-2 sm:px-4"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
