import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { isOwner } from "@/lib/owner";

/** Login is skipped only under `npm run dev`. Every production build requires it. */
export const LOGIN_REQUIRED = process.env.NODE_ENV !== "development";

const ownerId = () => process.env.AUTH_OWNER_GITHUB_ID;

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub],
  session: { strategy: "jwt" },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    signIn: ({ account }) =>
      account?.provider === "github" && isOwner(account.providerAccountId, ownerId()),
    // Runs on every session read, so changing the owner ends old sessions.
    jwt: ({ token, account }) => {
      if (account) token.githubId = account.providerAccountId;
      return isOwner(token.githubId, ownerId()) ? token : null;
    },
  },
});
