export type DeadlineLevel = "unconfirmed" | "closed" | "urgent" | "soon" | "open";

export const URGENT_DAYS = 7;
export const SOON_DAYS = 30;

const DAY_MS = 86_400_000;

/** Today's calendar date as YYYY-MM-DD, in the server's time zone. */
export function todayIso(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function describeDeadline(
  deadline: string | null,
  today: string,
): { level: DeadlineLevel; label: string; days?: number; date?: string; note?: string } {
  if (!deadline) return { level: "unconfirmed", label: "Unconfirmed" };

  // Both are parsed as UTC midnight, so clock changes cannot shift the count.
  const days = Math.round((Date.parse(deadline) - Date.parse(today)) / DAY_MS);
  const date = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(deadline));

  if (days < 0) {
    return { level: "closed", label: `${date} (closed)`, days, date, note: "closed" };
  }

  const left = days === 0 ? "today" : days === 1 ? "1 day left" : `${days} days left`;
  const level = days <= URGENT_DAYS ? "urgent" : days <= SOON_DAYS ? "soon" : "open";
  return { level, label: `${date} (${left})`, days, date, note: left };
}
