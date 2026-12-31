import { describe, expect, it } from "vitest";
import { describeDeadline, todayIso } from "./deadline";

const today = "2027-03-01";

describe("describeDeadline", () => {
  it.each([
    [null, "unconfirmed"],
    ["2027-02-28", "closed"],
    ["2027-03-01", "urgent"],
    ["2027-03-08", "urgent"],
    ["2027-03-09", "soon"],
    ["2027-03-31", "soon"],
    ["2027-04-01", "open"],
  ])("classifies %s as %s", (deadline, level) => {
    expect(describeDeadline(deadline, today).level).toBe(level);
  });

  it("words the time left", () => {
    expect(describeDeadline("2027-03-01", today).label).toBe("1 Mar 2027 (today)");
    expect(describeDeadline("2027-03-02", today).label).toBe("2 Mar 2027 (1 day left)");
    expect(describeDeadline("2027-03-02", today)).toMatchObject({
      date: "2 Mar 2027",
      note: "1 day left",
      days: 1,
    });
    expect(describeDeadline(null, today).label).toBe("Unconfirmed");
  });
});

it("formats today using the local calendar date", () => {
  expect(todayIso(new Date(2027, 0, 5, 23, 59))).toBe("2027-01-05");
});
