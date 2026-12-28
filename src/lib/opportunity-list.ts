import type { OpportunityType } from "./constants";
import { describeDeadline } from "./deadline";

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

const GROUPS = [
  "Closing within 30 days",
  "Closing later",
  "Scholarships with no confirmed deadline",
  "Graduate roles with no confirmed deadline",
  "Closed",
] as const;

function groupOf(listing: Listing, today: string): (typeof GROUPS)[number] {
  switch (describeDeadline(listing.deadline, today).level) {
    case "urgent":
    case "soon":
      return GROUPS[0];
    case "open":
      return GROUPS[1];
    case "unconfirmed":
      return listing.type === "scholarship" ? GROUPS[2] : GROUPS[3];
    case "closed":
      return GROUPS[4];
  }
}

/** Splits listings into headed groups, most pressing first. Order inside a group is kept. */
export function groupListings<Row extends { opportunity: Listing }>(
  rows: Row[],
  today: string,
): { title: string; rows: Row[] }[] {
  return GROUPS.map((title) => ({
    title,
    rows: rows.filter((row) => groupOf(row.opportunity, today) === title),
  })).filter((group) => group.rows.length > 0);
}

/** Keeps the first `limit` rows across all groups. */
export function limitGroups<Row>(groups: { title: string; rows: Row[] }[], limit: number) {
  let left = limit;
  return groups
    .map((group) => {
      const rows = group.rows.slice(0, left);
      left -= rows.length;
      return { title: group.title, total: group.rows.length, rows };
    })
    .filter((group) => group.rows.length > 0);
}
