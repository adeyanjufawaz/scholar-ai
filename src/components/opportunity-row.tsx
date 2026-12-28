import { Check, CircleAlert, Plus } from "lucide-react";
import Link from "next/link";
import { DeadlineLabel } from "@/components/deadline-label";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { TYPE_LABELS } from "@/lib/constants";
import { describeTag } from "@/lib/tags";
import { trackOpportunity } from "@/server/actions";
import type { opportunity as opportunityTable } from "@/server/db/schema";

export function OpportunityRow({
  opportunity,
  tracked,
  today,
}: {
  opportunity: typeof opportunityTable.$inferSelect;
  tracked: boolean;
  today: string;
}) {
  const isScholarship = opportunity.type === "scholarship";
  const tags = opportunity.tags
    // The funding line below already says this.
    .filter((tag) => !(tag === "check funding" && isScholarship && !opportunity.funding))
    .map(describeTag);
  const facts = tags.filter((tag) => tag.tone === "plain").map((tag) => tag.label);
  const flags = tags.filter((tag) => tag.tone !== "plain");

  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:gap-6 sm:px-5">
      <DeadlineLabel deadline={opportunity.deadline} today={today} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h3 className="leading-6 font-semibold text-pretty wrap-anywhere">
          <a
            href={opportunity.url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {opportunity.title}
          </a>
        </h3>
        <p className="text-sm text-muted-foreground">
          {[TYPE_LABELS[opportunity.type], opportunity.source, ...facts].join(" · ")}
        </p>
        {(isScholarship || opportunity.funding) && (
          <p className="text-sm">
            Funding:{" "}
            {opportunity.funding ?? <span className="font-medium text-soon">Unconfirmed</span>}
          </p>
        )}
        {flags.length > 0 && (
          <ul aria-label="Things to know" className="flex flex-wrap gap-1.5 pt-0.5">
            {flags.map(({ label, tone }) => (
              <li key={label}>
                <Badge
                  className={
                    tone === "warning"
                      ? "h-6 rounded-md bg-soon/10 text-soon"
                      : "h-6 rounded-md bg-good/10 text-good"
                  }
                >
                  {tone === "warning" ? <CircleAlert aria-hidden /> : <Check aria-hidden />}
                  {label}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
      {tracked ? (
        <Link
          href="/tracker"
          className={buttonVariants({ variant: "ghost", className: "-ml-3 self-start text-good sm:ml-0" })}
        >
          <Check aria-hidden />
          In tracker
        </Link>
      ) : (
        <form action={trackOpportunity} className="self-start">
          <input type="hidden" name="opportunityId" value={opportunity.id} />
          <Button type="submit" variant="outline" aria-label={`Track ${opportunity.title}`}>
            <Plus aria-hidden />
            Track
          </Button>
        </form>
      )}
    </li>
  );
}
