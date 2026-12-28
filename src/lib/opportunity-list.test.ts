import { expect, it } from "vitest";
import { groupListings, limitGroups, matchesSearch } from "./opportunity-list";

const today = "2027-03-01";
const listing = (title: string, deadline: string | null, type: "scholarship" | "graduate" = "scholarship") => ({
  opportunity: { type, title, deadline, source: "Scholars4Dev", funding: null, tags: ["uk", "masters"] },
});

it.each([
  ["", true],
  ["oxford", true],
  ["OXFORD uk", true],
  ["scholars4dev", true],
  ["oxford sweden", false],
])("search %j matches: %s", (search, expected) => {
  expect(matchesSearch(listing("Oxford award", null).opportunity, search)).toBe(expected);
});

const rows = [
  listing("role", null, "graduate"),
  listing("later", "2027-09-01"),
  listing("soon", "2027-03-10"),
  listing("closed", "2027-01-01"),
  listing("award", null),
];
const titles = (groups: { rows: typeof rows }[]) =>
  groups.map((group) => group.rows.map((row) => row.opportunity.title));

it("groups the most pressing listings first and drops empty groups", () => {
  expect(titles(groupListings(rows, today))).toEqual([["soon"], ["later"], ["award"], ["role"], ["closed"]]);
  expect(groupListings([rows[2]], today)).toHaveLength(1);
});

it("limits rows across groups but keeps each group's total", () => {
  const group = { title: "A", rows: [1, 2, 3] };
  expect(limitGroups([group, { title: "B", rows: [4] }], 2)).toEqual([
    { title: "A", total: 3, rows: [1, 2] },
  ]);
});
