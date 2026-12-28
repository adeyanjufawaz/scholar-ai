import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AddOpportunity } from "@/components/add-opportunity";
import { ListSkeleton } from "@/components/list-skeleton";
import { OpportunityRow } from "@/components/opportunity-row";
import { OpportunitySearch } from "@/components/opportunity-search";
import { buttonVariants } from "@/components/ui/button";
import { OPPORTUNITY_TYPES, type OpportunityType } from "@/lib/constants";
import { todayIso } from "@/lib/deadline";
import { isClosedToNigeria } from "@/lib/eligibility";
import { groupListings, limitGroups, matchesSearch } from "@/lib/opportunity-list";
import { listOpportunities } from "@/server/queries";

const PAGE_SIZE = 30;

const TABS = [
  { type: undefined, label: "All" },
  { type: "scholarship", label: "Scholarships" },
  { type: "graduate", label: "Graduate roles" },
] as const;

type Filters = { type?: OpportunityType; search: string; hideClosed: boolean };

function listHref({ type, search, hideClosed }: Filters, show?: number) {
  const query = new URLSearchParams();
  if (type) query.set("type", type);
  if (search) query.set("q", search);
  if (hideClosed) query.set("remote", "eligible");
  if (show) query.set("show", String(show));
  return query.size ? `/?${query}` : "/";
}

export default function OpportunitiesPage({ searchParams }: PageProps<"/">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Opportunities</h1>
        <AddOpportunity />
      </div>
      <Suspense fallback={<ListSkeleton label="Loading opportunities..." />}>
        <OpportunityList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function OpportunityList({
  searchParams,
}: Pick<PageProps<"/">, "searchParams">) {
  await connection();
  const params = await searchParams;
  const filters: Filters = {
    type: OPPORTUNITY_TYPES.find((value) => value === params.type),
    search: typeof params.q === "string" ? params.q.trim().slice(0, 100) : "",
    hideClosed: params.remote === "eligible",
  };
  const limit = Math.max(PAGE_SIZE, Math.trunc(Number(params.show)) || 0);
  const today = todayIso();

  const found = (await listOpportunities(today)).filter((row) =>
    matchesSearch(row.opportunity, filters.search),
  );
  const visible = filters.hideClosed
    ? found.filter((row) => !isClosedToNigeria(row.opportunity))
    : found;
  const ofType = (rows: typeof found, type?: OpportunityType) =>
    type ? rows.filter((row) => row.opportunity.type === type) : rows;

  const rows = ofType(visible, filters.type);
  const closedCount = ofType(found, filters.type).filter((row) =>
    isClosedToNigeria(row.opportunity),
  ).length;
  const groups = limitGroups(groupListings(rows, today), limit);
  const filtered = Boolean(filters.search || filters.hideClosed || filters.type);

  return (
    <>
      <div className="flex flex-col gap-4">
        <OpportunitySearch {...filters} closedCount={closedCount} />
        <nav aria-label="Filter by type" className="flex gap-1 border-b">
          {TABS.map(({ type, label }) => (
            <Link
              key={label}
              href={listHref({ ...filters, type })}
              scroll={false}
              aria-label={label}
              aria-current={type === filters.type ? "page" : undefined}
              className="-mb-px flex min-h-11 items-center gap-1.5 border-b-2 border-transparent px-2 text-sm font-medium whitespace-nowrap text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-[current=page]:border-primary aria-[current=page]:text-foreground sm:px-3"
            >
              {label}
              <span className="font-normal text-muted-foreground tabular-nums">
                {ofType(visible, type).length}
              </span>
            </Link>
          ))}
        </nav>
      </div>
      <p role="status" className="sr-only">
        {rows.length} {rows.length === 1 ? "opportunity" : "opportunities"} listed
      </p>
      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-14 text-center">
          <p className="font-semibold">
            {filtered ? "Nothing matches these filters" : "Nothing here yet"}
          </p>
          <p className="max-w-md text-sm text-muted-foreground">
            {filtered
              ? "Try a shorter search, or clear the filters to see everything."
              : "Run the collector to find opportunities, or add one you already know about."}
          </p>
          {filtered && (
            <Link href="/" className={buttonVariants({ variant: "outline" })}>
              Clear filters
            </Link>
          )}
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.title} aria-label={group.title} className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">
              {group.title}{" "}
              <span className="text-base font-normal text-muted-foreground tabular-nums">
                {group.total}
              </span>
            </h2>
            <ul className="divide-y rounded-xl border bg-card">
              {group.rows.map(({ opportunity, applicationId }) => (
                <OpportunityRow
                  key={opportunity.id}
                  opportunity={opportunity}
                  tracked={applicationId !== null}
                  today={today}
                />
              ))}
            </ul>
          </section>
        ))
      )}
      {rows.length > limit && (
        <div className="flex flex-col items-center gap-2">
          <p className="text-sm text-muted-foreground">
            Showing {limit} of {rows.length}
          </p>
          <Link
            href={listHref(filters, limit + PAGE_SIZE)}
            scroll={false}
            replace
            className={buttonVariants({ variant: "outline" })}
          >
            Show more
          </Link>
        </div>
      )}
    </>
  );
}
