"use client";

import { useEffect } from "react";
import { Band, headlineClass } from "@/components/band";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <Band>
        <h1 className={headlineClass}>Something went wrong</h1>
      </Band>
      <div role="alert" className="mx-auto flex w-full max-w-6xl flex-col items-start gap-4 px-4 py-10">
        <p className="max-w-md text-muted-foreground">
          The page could not be loaded. If you were saving something, check that it was saved.
        </p>
        <Button onClick={() => retry()}>Try again</Button>
      </div>
    </>
  );
}
