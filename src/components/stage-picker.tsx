"use client";

import { useActionState } from "react";
import { APPLICATION_STATUSES, STATUS_LABELS, type ApplicationStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { updateApplication } from "@/server/actions";

const STEPS = APPLICATION_STATUSES.filter((status) => status !== "accepted" && status !== "rejected");
const RESULTS = ["accepted", "rejected"] as const;

/** Moves an application to another stage in one click. */
export function StagePicker({
  id,
  title,
  status,
  notes,
  sentDate,
}: {
  id: number;
  title: string;
  status: ApplicationStatus;
  notes: string;
  sentDate: string | null;
}) {
  const [state, action, pending] = useActionState(updateApplication, null);
  const position = (STEPS as ApplicationStatus[]).indexOf(status);

  const stage = (value: ApplicationStatus, reached: boolean) => (
    <button
      key={value}
      type="submit"
      name="status"
      value={value}
      disabled={pending || value === status}
      aria-pressed={value === status}
      className={cn(
        "min-h-11 flex-1 cursor-pointer border-t-4 pt-2 text-left text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring disabled:cursor-default",
        reached ? "border-primary" : "border-border not-disabled:hover:border-input",
        value === status && "font-semibold text-foreground",
        value === "rejected" && reached && "border-muted-foreground",
        pending && "opacity-60",
      )}
    >
      {STATUS_LABELS[value]}
    </button>
  );

  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="notes" value={notes} />
      <input type="hidden" name="sentDate" value={sentDate ?? ""} />
      <div role="group" aria-label={`Stage of ${title}`} className="flex flex-col gap-x-6 gap-y-2 sm:flex-row">
        <div className="flex flex-2 gap-1">
          {STEPS.map((value, index) => stage(value, position === -1 || index <= position))}
        </div>
        <div className="flex flex-1 gap-1">{RESULTS.map((value) => stage(value, value === status))}</div>
      </div>
      <p role="status" className="text-sm text-urgent empty:sr-only">
        {!pending && state && !state.ok ? state.message : ""}
      </p>
    </form>
  );
}
