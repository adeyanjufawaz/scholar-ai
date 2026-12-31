import { describeDeadline, type DeadlineLevel } from "@/lib/deadline";

const LEVEL_CLASS: Record<DeadlineLevel, string> = {
  urgent: "font-medium text-urgent",
  soon: "font-medium text-soon",
  open: "text-foreground",
  unconfirmed: "italic text-muted-foreground",
  closed: "text-muted-foreground",
};

export function DeadlineLabel({
  deadline,
  today,
}: {
  deadline: string | null;
  today: string;
}) {
  const { level, label } = describeDeadline(deadline, today);
  return <span className={LEVEL_CLASS[level]}>{label}</span>;
}
