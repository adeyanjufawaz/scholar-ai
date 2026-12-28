import { describeDeadline, type DeadlineLevel } from "@/lib/deadline";
import { cn } from "@/lib/utils";

const NOTE_CLASS: Record<DeadlineLevel, string> = {
  urgent: "font-semibold text-urgent",
  soon: "font-semibold text-soon",
  open: "text-muted-foreground",
  unconfirmed: "",
  closed: "text-muted-foreground",
};

/** The deadline as the leading column of a row: one line on phones, two above. */
export function DeadlineLabel({
  deadline,
  today,
}: {
  deadline: string | null;
  today: string;
}) {
  const { level, date, note } = describeDeadline(deadline, today);
  return (
    <p className="flex gap-x-2 text-sm sm:w-32 sm:shrink-0 sm:flex-col">
      <span className="sr-only">Deadline: </span>
      {date ? (
        <>
          <span
            className={cn(
              "font-semibold tabular-nums sm:text-base",
              level === "closed" && "font-normal text-muted-foreground line-through",
            )}
          >
            {date}
          </span>{" "}
          <span className={NOTE_CLASS[level]}>{note}</span>
        </>
      ) : (
        <span className="text-muted-foreground sm:leading-6">Unconfirmed</span>
      )}
    </p>
  );
}
