import { LogOut } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { AddOpportunity } from "@/components/add-opportunity";
import { MainNav } from "@/components/main-nav";
import { LOGIN_REQUIRED, signOut } from "@/server/auth";

async function logOut() {
  "use server";
  await signOut({ redirectTo: "/login" });
}

function SignOut() {
  return (
    <form action={logOut}>
      <button
        type="submit"
        aria-label="Sign out"
        title="Sign out"
        className="flex size-9 items-center justify-center rounded-lg text-band-muted outline-none transition-colors hover:text-band-foreground focus-visible:ring-3 focus-visible:ring-marigold pointer-coarse:size-11"
      >
        <LogOut aria-hidden className="size-4" />
      </button>
    </form>
  );
}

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
          <div className="ml-auto flex items-center sm:gap-1">
            <AddOpportunity />
            {LOGIN_REQUIRED && <SignOut />}
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </>
  );
}
