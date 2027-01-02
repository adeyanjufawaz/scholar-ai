"use client";

import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { trackOpportunity } from "@/server/actions";

const ON_BAND =
  "border-band-border bg-transparent text-band-foreground hover:bg-band hover:text-band-foreground dark:border-band-border dark:bg-transparent dark:hover:bg-band";

export function TrackButton({
  id,
  title,
  tracked,
  onBand = false,
}: {
  id: number;
  title: string;
  tracked: boolean;
  onBand?: boolean;
}) {
  const [state, action, pending] = useActionState(trackOpportunity, null);

  if (tracked) {
    return (
      <Link
        href="/tracker"
        className={cn(
          buttonVariants({ variant: "ghost" }),
          "-ml-3 w-fit",
          onBand
            ? "text-band-foreground hover:bg-band hover:text-band-foreground dark:hover:bg-band"
            : "text-good",
        )}
      >
        <Check aria-hidden />
        In tracker
      </Link>
    );
  }
  return (
    <form action={action}>
      <input type="hidden" name="opportunityId" value={id} />
      <Button
        type="submit"
        variant="outline"
        disabled={pending}
        aria-label={`Track ${title}`}
        className={onBand ? ON_BAND : undefined}
      >
        <Plus aria-hidden />
        {pending ? "Tracking..." : "Track"}
      </Button>
      <p role="status" className={cn("pt-1 text-sm empty:sr-only", onBand ? "text-coral" : "text-urgent")}>
        {!pending && state && !state.ok ? state.message : ""}
      </p>
    </form>
  );
}
