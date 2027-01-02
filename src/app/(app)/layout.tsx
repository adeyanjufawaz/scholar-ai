import Link from "next/link";
import type { ReactNode } from "react";
import { AddOpportunity } from "@/components/add-opportunity";
import { MainNav } from "@/components/main-nav";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-10 bg-band text-band-foreground">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:gap-6">
          <Link
            href="/"
            className="rounded-sm font-extrabold sm:text-lg tracking-tight whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-marigold"
          >
            Scholar AI
          </Link>
          <MainNav />
          <div className="ml-auto">
            <AddOpportunity />
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </>
  );
}
