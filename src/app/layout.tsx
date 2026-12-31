import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import Link from "next/link";
import { AddOpportunity } from "@/components/add-opportunity";
import { MainNav } from "@/components/main-nav";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Scholar AI", template: "%s | Scholar AI" },
  description: "Funded scholarships, graduate roles and application tracking.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${schibsted.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="sticky top-0 z-10 bg-band text-band-foreground">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-2 px-4 sm:gap-6">
            <Link
              href="/"
              className="rounded-sm text-lg font-extrabold tracking-tight whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-marigold"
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
      </body>
    </html>
  );
}
