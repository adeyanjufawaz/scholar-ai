import { describeDeadline, type DeadlineLevel } from "@/lib/deadline";

const LEVEL_CLASS: Record<DeadlineLevel, string> = {
  urgent: "font-semibold text-urgent",
  soon: "font-semibold text-soon",
  open: "font-medium",
  unconfirmed: "font-medium text-soon",
  closed: "text-muted-foreground",
};

export function DeadlineLabel({ deadline, today }: { deadline: string | null; today: string }) {
  const { level, label } = describeDeadline(deadline, today);
  return <span className={LEVEL_CLASS[level]}>{label}</span>;
}
