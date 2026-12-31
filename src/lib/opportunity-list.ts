import type { OpportunityType } from "./constants";
import { describeDeadline } from "./deadline";
import { isClosedToNigeria } from "./eligibility";

type Listing = {
  type: OpportunityType;
  title: string;
  source: string;
  funding: string | null;
  tags: string[];
  deadline: string | null;
};

/** True when every word of the search appears somewhere in the listing. */
export function matchesSearch(listing: Listing, search: string): boolean {
  const text = [listing.title, listing.source, listing.funding ?? "", ...listing.tags]
    .join(" ")
    .toLowerCase();
  return search.toLowerCase().split(/\s+/).every((word) => text.includes(word));
}

/** `preview` is how many are shown before "Show more". */
const GROUPS = {
  dated: { title: "With a deadline", preview: 12 },
  scholarships: { title: "Scholarships with no confirmed deadline", preview: 12 },
  open: { title: "Remote roles open to Nigeria or worldwide", preview: 10 },
  roles: { title: "Other graduate roles", preview: 10 },
  limited: { title: "Remote roles that do not list Nigeria", preview: 0 },
  closed: { title: "Closed", preview: 0 },
} as const;
export type GroupKey = keyof typeof GROUPS;

function groupOf(listing: Listing, today: string): GroupKey {
  const { level } = describeDeadline(listing.deadline, today);
  if (level === "closed") return "closed";
  if (level !== "unconfirmed") return "dated";
  if (listing.type === "scholarship") return "scholarships";
  if (isClosedToNigeria(listing)) return "limited";
  return listing.tags.some((tag) => tag === "open to nigeria" || tag === "worldwide")
    ? "open"
    : "roles";
}

/** Splits listings into groups, most useful first. Order inside a group is kept. */
export function groupListings<Row extends { opportunity: Listing }>(rows: Row[], today: string) {
  return (Object.keys(GROUPS) as GroupKey[])
    .map((key) => ({
      key,
      ...GROUPS[key],
      rows: rows.filter((row) => groupOf(row.opportunity, today) === key),
    }))
    .filter((group) => group.rows.length > 0);
}

const NAMES_EMPLOYER = ["Himalayas", "Arbeitnow", "Arbeitnow UK"];

/** The collector saves roles as "Role at Company". Typed-in titles are left whole. */
export function splitRole({ title, source }: { title: string; source: string }): {
  role: string;
  company?: string;
} {
  const at = title.lastIndexOf(" at ");
  if (at < 1 || !NAMES_EMPLOYER.includes(source)) return { role: title };
  return { role: title.slice(0, at), company: title.slice(at + 4) };
}
