import { encode } from "next-auth/jwt";

// Used only by the local test server. These are not real credentials.
export const OWNER_ID = "1001";
export const AUTH_ENV = {
  AUTH_SECRET: "end-to-end-tests-only-not-a-real-secret",
  AUTH_GITHUB_ID: "test-client",
  AUTH_GITHUB_SECRET: "test-client-secret",
  AUTH_OWNER_GITHUB_ID: OWNER_ID,
  AUTH_TRUST_HOST: "true",
};

/** A signed session like the one Auth.js sets after a GitHub login. */
export async function sessionCookie(githubId: string, secret = AUTH_ENV.AUTH_SECRET) {
  const name = "authjs.session-token";
  const value = await encode({ token: { name: "Tester", githubId }, secret, salt: name });
  return { name, value, domain: "localhost", path: "/", httpOnly: true, sameSite: "Lax" as const };
}
