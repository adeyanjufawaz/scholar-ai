import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ApplicationForm } from "@/components/application-form";
import { Band, headlineClass, PageSkeleton } from "@/components/band";
import { StagePicker } from "@/components/stage-picker";
import { buttonVariants } from "@/components/ui/button";
import { describeDeadline, todayIso, type DeadlineLevel } from "@/lib/deadline";
import { cn } from "@/lib/utils";
import { listApplications } from "@/server/queries";

export const metadata: Metadata = { title: "Tracker" };

const LEVEL_CLASS: Record<DeadlineLevel, string> = {
  urgent: "text-urgent",
  soon: "text-soon",
  open: "",
  unconfirmed: "text-muted-foreground",
  closed: "text-muted-foreground",
};

type Row = Awaited<ReturnType<typeof listApplications>>[number];

function headline(rows: Row[], today: string) {
  if (rows.length === 0) return "Nothing tracked yet";
  // Rows come soonest first, so the first unsent one with time left is next.
  for (const { application, opportunity } of rows) {
    const { days } = describeDeadline(opportunity.deadline, today);
    const unsent = application.status === "saved" || application.status === "drafting";
    if (!unsent || days === undefined || days < 0) continue;
    if (days === 0) return "Your next application is due today";
    return `${days} ${days === 1 ? "day" : "days"} to send your next application`;
  }
  return `${rows.length} ${rows.length === 1 ? "application" : "applications"} tracked`;
}

export default function TrackerPage() {
  return (
    <Suspense fallback={<PageSkeleton label="Loading applications..." />}>
      <Applications />
    </Suspense>
  );
}

async function Applications() {
  await connection();
  const today = todayIso();
  const rows = await listApplications();

  return (
    <>
      <Band>
        <h1 className={headlineClass}>{headline(rows, today)}</h1>
      </Band>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        {rows.length === 0 ? (
          <div className="flex flex-col items-start gap-4">
            <p className="max-w-md text-muted-foreground">
              Choose Track on an opportunity to follow its deadline, stage and notes here.
            </p>
            <Link href="/" className={buttonVariants()}>
              Browse opportunities
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-4">
            {rows.map((row) => (
              <Application key={row.application.id} row={row} today={today} />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function Application({ row: { application, opportunity }, today }: { row: Row; today: string }) {
  const { level, days, date } = describeDeadline(opportunity.deadline, today);
  const sent = !["saved", "drafting"].includes(application.status);
  const counting = days !== undefined && days >= 0 && !sent;

  return (
    <li className="flex flex-col gap-5 rounded-xl border bg-card p-5 sm:flex-row sm:gap-8 sm:p-7">
      <div className="sm:w-36 sm:shrink-0">
        {counting && (
          <p className={cn("flex items-end gap-2 sm:block", LEVEL_CLASS[level])}>
            <span className="text-6xl leading-none font-extrabold tracking-tighter tabular-nums sm:block sm:text-7xl">
              {days}
            </span>
            <span className="font-semibold">{days === 1 ? "day left" : "days left"}</span>
          </p>
        )}
        <p className="text-sm text-muted-foreground">
          {date ? `${level === "closed" ? "Closed" : "Closes"} ${date}` : "Deadline unconfirmed"}
        </p>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-5">
        <h2 className="text-xl leading-snug font-bold text-pretty wrap-anywhere">
          <a
            href={opportunity.url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
          >
            {opportunity.title}
          </a>
        </h2>
        <StagePicker
          id={application.id}
          title={opportunity.title}
          status={application.status}
          notes={application.notes}
          sentDate={application.sentDate}
        />
        {(sent || application.sentDate || application.notes) && (
          <div className="flex flex-col gap-1 text-sm">
            {application.sentDate ? (
              <p>Sent {describeDeadline(application.sentDate, today).date}</p>
            ) : (
              sent && <p className="text-soon">No sent date recorded</p>
            )}
            {application.notes && (
              <p className="line-clamp-3 max-w-prose whitespace-pre-line text-muted-foreground wrap-anywhere">
                {application.notes}
              </p>
            )}
          </div>
        )}
        <details className="group">
          <summary className="flex min-h-9 w-fit cursor-pointer list-none items-center gap-1 rounded-sm text-sm font-medium text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
            Date sent and notes
            <ChevronDown aria-hidden className="size-4 group-open:rotate-180" />
          </summary>
          <div className="pt-3">
            <ApplicationForm
              id={application.id}
              status={application.status}
              notes={application.notes}
              sentDate={application.sentDate}
            />
          </div>
        </details>
      </div>
    </li>
  );
}
