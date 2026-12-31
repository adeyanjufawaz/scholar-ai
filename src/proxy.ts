import { NextResponse } from "next/server";
import { auth, LOGIN_REQUIRED } from "@/server/auth";

// Sends visitors to the login page early. The real check is requireOwner().
export const proxy = LOGIN_REQUIRED
  ? auth((request) => {
      // Server Actions redirect for themselves; a proxy redirect breaks the open page.
      if (request.method === "POST") return;
      const signedIn = Boolean(request.auth?.user);
      const onLogin = request.nextUrl.pathname === "/login";
      if (signedIn === onLogin) {
        return NextResponse.redirect(new URL(signedIn ? "/" : "/login", request.nextUrl));
      }
    })
  : () => NextResponse.next();

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico).*)"],
};
