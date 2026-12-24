import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Scholar AI", template: "%s | Scholar AI" },
  description: "Funded scholarships, graduate roles and application tracking.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="bg-header">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-5">
            <div>
              <p className="text-xl font-semibold text-header-foreground">
                Scholar AI
              </p>
              <p className="text-sm text-header-muted">
                Funded study and graduate opportunities
              </p>
            </div>
            <nav aria-label="Main" className="flex gap-5 text-sm font-medium text-header-foreground">
              <Link href="/" className="underline-offset-4 hover:underline">
                Opportunities
              </Link>
              <Link href="/tracker" className="underline-offset-4 hover:underline">
                Tracker
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
