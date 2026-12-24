import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ApplicationForm } from "@/components/application-form";
import { DeadlineLabel } from "@/components/deadline-label";
import { Card, CardContent } from "@/components/ui/card";
import { todayIso } from "@/lib/deadline";
import { listApplications } from "@/server/queries";

export const metadata: Metadata = { title: "Tracker" };

export default function TrackerPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Tracker</h1>
      <Suspense fallback={<p className="text-muted-foreground">Loading applications...</p>}>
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
      <p className="text-muted-foreground">
        You are not tracking anything yet. Choose Track on an{" "}
        <Link href="/" className="text-link underline underline-offset-4">
          opportunity
        </Link>{" "}
        to start.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {rows.map(({ application, opportunity }) => (
        <li key={application.id}>
          <Card>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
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
                <p>
                  Deadline: <DeadlineLabel deadline={opportunity.deadline} today={today} />
                </p>
              </div>
              <ApplicationForm
                id={application.id}
                status={application.status}
                notes={application.notes}
                sentDate={application.sentDate}
              />
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
