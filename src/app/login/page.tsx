import type { Metadata } from "next";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { signIn } from "@/server/auth";

export const metadata: Metadata = { title: "Sign in" };

async function logIn() {
  "use server";
  await signIn("github", { redirectTo: "/" });
}

async function LoginError({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="text-sm text-destructive">
      {error === "AccessDenied"
        ? "That GitHub account cannot use this app."
        : "Sign-in did not work. Please try again."}
    </p>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-12">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-extrabold tracking-tight">Scholar AI</h1>
        <p className="text-muted-foreground">This is a private app. Sign in to continue.</p>
      </div>
      <Suspense>
        <LoginError searchParams={searchParams} />
      </Suspense>
      <form action={logIn}>
        <Button type="submit" className="w-full">
          Sign in with GitHub
        </Button>
      </form>
    </main>
  );
}
