import { expect, it } from "vitest";
import { describeTag } from "./tags";

it.each([
  ["uk", "UK", "plain"],
  ["united states only", "United States only", "plain"],
  ["27 countries", "27 countries", "plain"],
  ["mentions nigeria", "Mentions Nigeria", "plain"],
  ["open to nigeria", "Open to Nigeria", "good"],
  ["computer science", "Computer Science", "good"],
  ["check eligibility", "Eligibility unconfirmed", "warning"],
  ["constructor", "Constructor", "plain"],
])("shows %s as %s (%s)", (tag, label, tone) => {
  expect(describeTag(tag)).toEqual({ label, tone });
});
