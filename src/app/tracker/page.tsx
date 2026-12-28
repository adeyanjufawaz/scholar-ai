import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ApplicationForm } from "@/components/application-form";
import { DeadlineLabel } from "@/components/deadline-label";
import { ListSkeleton } from "@/components/list-skeleton";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { APPLICATION_STATUSES, STATUS_LABELS, type ApplicationStatus } from "@/lib/constants";
import { describeDeadline, todayIso } from "@/lib/deadline";
import { listApplications } from "@/server/queries";

export const metadata: Metadata = { title: "Tracker" };

const STATUS_CLASS: Record<ApplicationStatus, string> = {
  saved: "bg-muted text-foreground",
  drafting: "bg-soon/10 text-soon",
  submitted: "bg-good/10 text-good",
  interview: "bg-good/10 text-good",
  accepted: "bg-primary text-primary-foreground",
  rejected: "bg-muted text-muted-foreground",
};

export default function TrackerPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold tracking-tight">Tracker</h1>
      <Suspense fallback={<ListSkeleton label="Loading applications..." />}>
        <ApplicationList />
      </Suspense>
    </div>
  );
}

async function ApplicationList() {
  await connection();
  const today = todayIso();
  const rows = await listApplications();

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-14 text-center">
        <p className="font-semibold">You are not tracking anything yet</p>
        <p className="max-w-md text-sm text-muted-foreground">
          Choose Track on an opportunity to follow its deadline, status and notes here.
        </p>
        <Link href="/" className={buttonVariants()}>
          Browse opportunities
        </Link>
      </div>
    );
  }

  return (
    <>
      <dl aria-label="Applications by status" className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-6">
        {APPLICATION_STATUSES.map((status) => {
          const count = rows.filter((row) => row.application.status === status).length;
          return (
            <div key={status} className="flex flex-col-reverse bg-card px-4 py-3">
              <dt className="text-sm text-muted-foreground">{STATUS_LABELS[status]}</dt>
              <dd
                className={
                  count ? "text-2xl font-bold tabular-nums" : "text-2xl text-muted-foreground tabular-nums"
                }
              >
                {count}
              </dd>
            </div>
          );
        })}
      </dl>
      <ul className="divide-y rounded-xl border bg-card">
        {rows.map(({ application, opportunity }) => (
          <li key={application.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:gap-6 sm:px-5">
            <DeadlineLabel deadline={opportunity.deadline} today={today} />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <h2 className="min-w-0 flex-1 basis-60 leading-6 font-semibold text-pretty wrap-anywhere">
                  <a
                    href={opportunity.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-sm underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {opportunity.title}
                  </a>
                </h2>
                <Badge className={`h-6 rounded-md ${STATUS_CLASS[application.status]}`}>
                  {STATUS_LABELS[application.status]}
                </Badge>
              </div>
              {application.sentDate && (
                <p className="text-sm text-muted-foreground">
                  Sent {describeDeadline(application.sentDate, today).date}
                </p>
              )}
              {application.notes && (
                <p className="line-clamp-2 text-sm wrap-anywhere whitespace-pre-line">
                  {application.notes}
                </p>
              )}
              <details className="group">
                <summary className="flex min-h-9 w-fit cursor-pointer list-none items-center gap-1 rounded-sm text-sm font-medium text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50 pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
                  Update application
                  <ChevronDown
                    aria-hidden
                    className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                  />
                </summary>
                <div className="pt-3 pb-1">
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
        ))}
      </ul>
    </>
  );
}
