"use client";

import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { trackOpportunity } from "@/server/actions";

const ON_BAND =
  "border-band-border bg-transparent text-band-foreground hover:bg-band hover:text-band-foreground dark:border-band-border dark:bg-transparent dark:hover:bg-band";

function Submit({ title, className }: { title: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="outline" disabled={pending} aria-label={`Track ${title}`} className={className}>
      <Plus aria-hidden />
      {pending ? "Tracking..." : "Track"}
    </Button>
  );
}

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
    <form action={trackOpportunity}>
      <input type="hidden" name="opportunityId" value={id} />
      <Submit title={title} className={onBand ? ON_BAND : undefined} />
    </form>
  );
}
