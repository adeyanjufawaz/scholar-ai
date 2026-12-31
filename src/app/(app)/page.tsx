import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Band, headlineClass, PageSkeleton } from "@/components/band";
import { DeadlineCard, OpportunityCard, RoleRow } from "@/components/opportunity-items";
import { OpportunitySearch } from "@/components/opportunity-search";
import { buttonVariants } from "@/components/ui/button";
import { OPPORTUNITY_TYPES, type OpportunityType } from "@/lib/constants";
import { describeDeadline, SOON_DAYS, todayIso } from "@/lib/deadline";
import { groupListings, matchesSearch, type GroupKey } from "@/lib/opportunity-list";
import { listOpportunities } from "@/server/queries";

const TOP_DEADLINES = 4;

const TABS = [
  { type: undefined, label: "All" },
  { type: "scholarship", label: "Scholarships" },
  { type: "graduate", label: "Graduate roles" },
] as const;

const NOTES: Partial<Record<GroupKey, string>> = {
  open: "According to Himalayas. Deadlines are unconfirmed, so check each advert.",
  roles: "Deadlines are unconfirmed, so check each advert.",
  limited: "Himalayas lists other countries for these. Deadlines are unconfirmed.",
};

type Row = Awaited<ReturnType<typeof listOpportunities>>[number];

function listHref(type: OpportunityType | undefined, search: string) {
  const query = new URLSearchParams();
  if (type) query.set("type", type);
  if (search) query.set("q", search);
  return query.size ? `/?${query}` : "/";
}

function headline(rows: Row[], search: string, today: string, type?: OpportunityType) {
  if (search) return `${rows.length} ${rows.length === 1 ? "result" : "results"} for “${search}”`;
  if (rows.length === 0) return "Nothing here yet";
  const soon = rows.filter(({ opportunity }) => {
    const { days } = describeDeadline(opportunity.deadline, today);
    return days !== undefined && days >= 0 && days <= SOON_DAYS;
  }).length;
  if (soon > 0) return `${soon} ${soon === 1 ? "deadline" : "deadlines"} in the next ${SOON_DAYS} days`;
  const [one, many] =
    type === "graduate"
      ? ["graduate role", "graduate roles"]
      : type === "scholarship"
        ? ["scholarship", "scholarships"]
        : ["opportunity", "opportunities"];
  return `${rows.length} ${rows.length === 1 ? one : many} to explore`;
}

export default function OpportunitiesPage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<PageSkeleton label="Loading opportunities..." />}>
      <Opportunities searchParams={searchParams} />
    </Suspense>
  );
}

async function Opportunities({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  await connection();
  const params = await searchParams;
  const type = OPPORTUNITY_TYPES.find((value) => value === params.type);
  const search = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const today = todayIso();

  const found = (await listOpportunities(today)).filter((row) =>
    matchesSearch(row.opportunity, search),
  );
  const ofType = (value?: OpportunityType) =>
    value ? found.filter((row) => row.opportunity.type === value) : found;
  const rows = ofType(type);

  // The nearest deadlines lead the page. A search shows plain results instead.
  const allGroups = groupListings(rows, today);
  const top = search
    ? []
    : (allGroups.find((group) => group.key === "dated")?.rows.slice(0, TOP_DEADLINES) ?? []);
  const groups = groupListings(rows.filter((row) => !top.includes(row)), today);

  return (
    <>
      <Band>
        <h1 aria-live="polite" className={headlineClass}>
          {headline(rows, search, today, type)}
        </h1>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <OpportunitySearch type={type} search={search} />
          <nav aria-label="Filter by type" className="flex gap-1 max-sm:-mx-2">
            {TABS.map((tab) => (
              <Link
                key={tab.label}
                href={listHref(tab.type, search)}
                scroll={false}
                aria-label={tab.label}
                aria-current={tab.type === type ? "page" : undefined}
                className="flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium whitespace-nowrap text-band-muted outline-none transition-colors hover:text-band-foreground focus-visible:ring-3 focus-visible:ring-marigold aria-[current=page]:bg-band-raised aria-[current=page]:text-band-foreground sm:px-4"
              >
                {tab.label}
                <span className="font-normal text-band-muted tabular-nums">{ofType(tab.type).length}</span>
              </Link>
            ))}
          </nav>
        </div>
        {top.length > 0 && (
          <ul aria-label="Nearest deadlines" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {top.map((row) => (
              <DeadlineCard key={row.opportunity.id} row={row} today={today} />
            ))}
          </ul>
        )}
      </Band>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-10">
        {rows.length === 0 && (
          <div className="flex flex-col items-start gap-3">
            <p className="text-lg font-semibold">
              {search ? "Nothing matches that search" : "No opportunities saved"}
            </p>
            <p className="max-w-md text-muted-foreground">
              {search
                ? "Try one word, such as a country or a university."
                : "Run the collector to find some, or add one you already know about."}
            </p>
            {search && (
              <Link href={listHref(type, "")} className={buttonVariants({ variant: "outline" })}>
                Clear search
              </Link>
            )}
          </div>
        )}
        {groups.map(({ key, title, preview, rows: groupRows }) => (
          <section key={key} aria-label={title} className="flex flex-col gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-balance">
                {title}{" "}
                <span className="font-normal text-muted-foreground tabular-nums">{groupRows.length}</span>
              </h2>
              {NOTES[key] && <p className="text-sm text-muted-foreground">{NOTES[key]}</p>}
            </div>
            {preview > 0 && <Items group={key} rows={groupRows.slice(0, preview)} today={today} />}
            {groupRows.length > preview && (
              // A search opens everything, so a match is never hidden.
              <details key={search} open={Boolean(search)} className="group">
                <summary
                  className={buttonVariants({
                    variant: "outline",
                    className: "cursor-pointer list-none group-open:mb-4 [&::-webkit-details-marker]:hidden",
                  })}
                >
                  <span className="group-open:hidden">
                    Show {groupRows.length - preview} {preview > 0 ? "more" : key === "closed" ? "closed" : "roles"}
                  </span>
                  <span className="hidden group-open:inline">Hide</span>
                  <ChevronDown aria-hidden className="group-open:rotate-180" />
                </summary>
                <Items group={key} rows={groupRows.slice(preview)} today={today} />
              </details>
            )}
          </section>
        ))}
      </div>
    </>
  );
}

function Items({ group, rows, today }: { group: GroupKey; rows: Row[]; today: string }) {
  if (group === "open" || group === "roles" || group === "limited") {
    return (
      <ul className="divide-y rounded-xl border bg-card">
        {rows.map((row) => (
          <RoleRow key={row.opportunity.id} row={row} />
        ))}
      </ul>
    );
  }
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {rows.map((row) => (
        <OpportunityCard key={row.opportunity.id} row={row} today={today} />
      ))}
    </ul>
  );
}
