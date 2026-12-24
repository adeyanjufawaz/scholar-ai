import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { DeadlineLabel } from "@/components/deadline-label";
import { OpportunityForm } from "@/components/opportunity-form";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { OPPORTUNITY_TYPES, TYPE_LABELS } from "@/lib/constants";
import { todayIso } from "@/lib/deadline";
import { trackOpportunity } from "@/server/actions";
import { listOpportunities } from "@/server/queries";

const FILTERS = [
  { type: undefined, label: "All", href: "/" },
  { type: "scholarship", label: "Scholarships", href: "/?type=scholarship" },
  { type: "graduate", label: "Graduate roles", href: "/?type=graduate" },
] as const;

export default function OpportunitiesPage({ searchParams }: PageProps<"/">) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Opportunities</h1>
      <Card>
        <CardContent>
          <details>
            <summary className="cursor-pointer font-medium text-link">
              Add an opportunity
            </summary>
            <div className="pt-4">
              <OpportunityForm />
            </div>
          </details>
        </CardContent>
      </Card>
      <Suspense fallback={<p className="text-muted-foreground">Loading opportunities...</p>}>
        <OpportunityList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function OpportunityList({
  searchParams,
}: Pick<PageProps<"/">, "searchParams">) {
  await connection();
  const { type: requested } = await searchParams;
  const type = OPPORTUNITY_TYPES.find((value) => value === requested);
  const today = todayIso();
  const rows = await listOpportunities(today, type);

  return (
    <>
      <nav aria-label="Filter by type" className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Link
            key={filter.label}
            href={filter.href}
            aria-current={filter.type === type ? "page" : undefined}
            className={buttonVariants({
              variant: filter.type === type ? "default" : "outline",
            })}
          >
            {filter.label}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">
          Nothing here yet. Run the collector or add an opportunity above.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {rows.map(({ opportunity, applicationId }) => (
            <li key={opportunity.id}>
              <Card>
                <CardContent className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <h2 className="text-base font-semibold break-words">
                      <a
                        href={opportunity.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-link underline-offset-4 hover:underline"
                      >
                        {opportunity.title}
                      </a>
                    </h2>
                    <p className="text-muted-foreground">
                      {TYPE_LABELS[opportunity.type]} from {opportunity.source}
                    </p>
                    <p>
                      Deadline: <DeadlineLabel deadline={opportunity.deadline} today={today} />
                    </p>
                    {(opportunity.type === "scholarship" || opportunity.funding) && (
                      <p>
                        Funding:{" "}
                        {opportunity.funding ?? (
                          <span className="text-muted-foreground italic">Unconfirmed</span>
                        )}
                      </p>
                    )}
                    {opportunity.tags.length > 0 && (
                      <ul aria-label="Tags" className="flex flex-wrap gap-1.5">
                        {opportunity.tags.map((tag) => (
                          <li key={tag}>
                            <Badge className="bg-tag text-tag-foreground">{tag}</Badge>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {applicationId ? (
                    <Link href="/tracker" className={buttonVariants({ variant: "outline" })}>
                      In tracker
                    </Link>
                  ) : (
                    <form action={trackOpportunity}>
                      <input type="hidden" name="opportunityId" value={opportunity.id} />
                      <Button type="submit" aria-label={`Track ${opportunity.title}`}>
                        Track
                      </Button>
                    </form>
                  )}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
