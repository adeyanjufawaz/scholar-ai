import { expect, it } from "vitest";
import { isClosedToNigeria } from "./eligibility";

it.each([
  ["Himalayas", ["remote", "united states only"], true],
  ["Himalayas", ["remote", "27 countries"], true],
  ["Himalayas", ["remote", "open to nigeria"], false],
  ["Himalayas", ["remote", "worldwide"], false],
  ["Arbeitnow", ["berlin", "remote"], false],
  ["Arbeitnow", ["berlin"], false],
])("%s job tagged %j: closed is %s", (source, tags, closed) => {
  expect(isClosedToNigeria({ source, tags })).toBe(closed);
});
