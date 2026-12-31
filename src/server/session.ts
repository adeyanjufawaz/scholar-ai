import "server-only";
import { redirect } from "next/navigation";
import { auth, LOGIN_REQUIRED } from "./auth";

/** Call before every database read or write. The proxy alone is not enough. */
export async function requireOwner(): Promise<void> {
  if (!LOGIN_REQUIRED) return;
  const session = await auth();
  // Check for a user: a misconfigured Auth.js can return an error object instead.
  if (!session?.user) redirect("/login");
}
