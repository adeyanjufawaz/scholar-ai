import { expect, it } from "vitest";
import { groupListings, matchesSearch, splitRole } from "./opportunity-list";

const listing = (title: string, values: Partial<Parameters<typeof matchesSearch>[0]> = {}) => ({
  opportunity: {
    type: "scholarship" as const,
    title,
    deadline: null,
    source: "Scholars4Dev",
    funding: null,
    tags: ["uk", "masters"],
    ...values,
  },
});

it.each([
  ["", true],
  ["oxford", true],
  ["OXFORD uk", true],
  ["scholars4dev", true],
  ["oxford sweden", false],
])("search %j matches: %s", (search, expected) => {
  expect(matchesSearch(listing("Oxford award").opportunity, search)).toBe(expected);
});

it("groups the most useful listings first and drops empty groups", () => {
  const role = { type: "graduate" as const, source: "Himalayas" };
  const rows = [
    listing("limited", { ...role, tags: ["remote", "india only"] }),
    listing("on site", { ...role, source: "Arbeitnow", tags: ["berlin"] }),
    listing("anywhere", { ...role, tags: ["remote", "worldwide"] }),
    listing("closed", { deadline: "2027-01-01" }),
    listing("award"),
    listing("dated", { deadline: "2027-03-01" }),
  ];
  const groups = groupListings(rows, "2027-03-01");
  expect(groups.map((group) => [group.key, ...group.rows.map((row) => row.opportunity.title)])).toEqual([
    ["dated", "dated"],
    ["scholarships", "award"],
    ["open", "anywhere"],
    ["roles", "on site"],
    ["limited", "limited"],
    ["closed", "closed"],
  ]);
  expect(groupListings([rows[4]], "2027-03-01")).toHaveLength(1);
});

it("separates the employer only in collected roles", () => {
  expect(splitRole({ title: "Look at Me Engineer at Acme", source: "Himalayas" })).toEqual({
    role: "Look at Me Engineer",
    company: "Acme",
  });
  expect(splitRole({ title: "Research at Oxford", source: "A friend" })).toEqual({
    role: "Research at Oxford",
  });
});
