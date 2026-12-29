import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { DeadlineLabel } from "@/components/deadline-label";
import { TrackButton } from "@/components/track-button";
import { Badge } from "@/components/ui/badge";
import { describeDeadline } from "@/lib/deadline";
import { splitRole } from "@/lib/opportunity-list";
import { describeTag } from "@/lib/tags";
import { cn } from "@/lib/utils";
import type { listOpportunities } from "@/server/queries";

type Row = Awaited<ReturnType<typeof listOpportunities>>[number];

/** Tags already shown in words elsewhere on the item. */
const SPELLED_OUT = ["check funding", "check eligibility", "mentions nigeria"];

function TitleLink({ url, children }: { url: string; children: ReactNode }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
    >
      {children}
    </a>
  );
}

function Unconfirmed() {
  return <span className="font-medium text-soon">Unconfirmed</span>;
}

/** A coming deadline, led by the number of days left. Sits on the dark band. */
export function DeadlineCard({ row: { opportunity, applicationId }, today }: { row: Row; today: string }) {
  const { days, date, level } = describeDeadline(opportunity.deadline, today);
  const unclear = [
    !opportunity.funding && "Funding",
    opportunity.tags.includes("check eligibility") && "Eligibility",
  ].filter(Boolean);

  return (
    <li className="flex gap-4 rounded-xl bg-band-raised p-4 sm:flex-col sm:gap-3 sm:p-5">
      <p
        className={cn(
          "w-16 shrink-0 sm:flex sm:w-auto sm:items-end sm:gap-2",
          level === "urgent" ? "text-coral" : level === "soon" ? "text-marigold" : "text-band-foreground",
        )}
      >
        <span className="block text-5xl leading-none font-extrabold tracking-tighter tabular-nums sm:text-7xl">
          {days}
        </span>
        <span className="text-sm font-semibold sm:pb-1.5">{days === 1 ? "day left" : "days left"}</span>
      </p>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <h3 className="leading-snug font-semibold text-pretty wrap-anywhere">
            <TitleLink url={opportunity.url}>{opportunity.title}</TitleLink>
          </h3>
          <p className="text-sm text-band-muted">Closes {date}</p>
          {opportunity.funding && <p className="text-sm text-band-muted">{opportunity.funding}</p>}
          {unclear.length > 0 && (
            <p className="flex items-center gap-1.5 text-sm text-marigold">
              <CircleAlert aria-hidden className="size-4 shrink-0" />
              {unclear.join(" and ").replace("and E", "and e")} unconfirmed
            </p>
          )}
        </div>
        <div className="sm:mt-auto">
          <TrackButton id={opportunity.id} title={opportunity.title} tracked={applicationId !== null} onBand />
        </div>
      </div>
    </li>
  );
}

/** The full facts: used for scholarships and anything with a deadline. */
export function OpportunityCard({ row: { opportunity, applicationId }, today }: { row: Row; today: string }) {
  const { tags } = opportunity;
  const others = tags.filter((tag) => !SPELLED_OUT.includes(tag)).map(describeTag);
  const facts: [string, ReactNode][] = [
    ["Deadline", <DeadlineLabel key="deadline" deadline={opportunity.deadline} today={today} />],
  ];
  if (opportunity.type === "scholarship" || opportunity.funding) {
    facts.push(["Funding", opportunity.funding ?? <Unconfirmed key="funding" />]);
  }
  if (tags.includes("check eligibility")) {
    facts.push(["Eligibility", <Unconfirmed key="eligibility" />]);
  } else if (tags.includes("mentions nigeria")) {
    facts.push(["Eligibility", "Nigeria is mentioned in the post"]);
  }

  return (
    <li className="flex flex-col gap-4 rounded-xl border bg-card p-5">
      <div className="flex flex-col gap-1.5">
        <h3 className="text-lg leading-snug font-semibold text-pretty wrap-anywhere">
          <TitleLink url={opportunity.url}>{opportunity.title}</TitleLink>
        </h3>
        <p className="text-sm text-muted-foreground">
          {[...others.filter((tag) => tag.tone === "plain").map((tag) => tag.label), opportunity.source].join(" · ")}
        </p>
        {others
          .filter((tag) => tag.tone === "good")
          .map((tag) => (
            <Badge key={tag.label} className="h-6 rounded-md bg-good/10 text-good">
              {tag.label}
            </Badge>
          ))}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        {facts.map(([name, value]) => (
          <div key={name} className="col-span-2 grid grid-cols-subgrid">
            <dt className="text-muted-foreground">{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto">
        <TrackButton id={opportunity.id} title={opportunity.title} tracked={applicationId !== null} />
      </div>
    </li>
  );
}

/** One compact line for a role. Its group states that deadlines are unconfirmed. */
export function RoleRow({ row: { opportunity, applicationId } }: { row: Row }) {
  const { role, company } = splitRole(opportunity);
  const tags = opportunity.tags.map((tag) => describeTag(tag).label);
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-0.5 py-3 pr-3 pl-5 sm:grid-cols-[minmax(0,5fr)_minmax(0,3fr)_7.5rem]">
      <div className="min-w-0">
        <h3 className="leading-snug font-semibold text-pretty wrap-anywhere">
          <TitleLink url={opportunity.url}>{role}</TitleLink>
        </h3>
        <p className="text-sm text-muted-foreground wrap-anywhere">
          {company ? `${company} · ${opportunity.source}` : opportunity.source}
        </p>
        {opportunity.funding && <p className="text-sm">{opportunity.funding}</p>}
      </div>
      <p className="col-start-1 text-sm wrap-anywhere sm:col-start-2">{tags.join(" · ")}</p>
      <div className="col-start-2 row-span-2 row-start-1 justify-self-end sm:col-start-3 sm:row-span-1">
        <TrackButton id={opportunity.id} title={opportunity.title} tracked={applicationId !== null} />
      </div>
    </li>
  );
}
