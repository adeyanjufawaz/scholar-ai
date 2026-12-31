import { describe, expect, it } from "vitest";
import { isOwner } from "./owner";

describe("isOwner", () => {
  it("accepts only the configured account", () => {
    expect(isOwner("1001", "1001")).toBe(true);
    expect(isOwner("1002", "1001")).toBe(false);
  });

  it("accepts nobody when an id is missing", () => {
    expect(isOwner("1001", undefined)).toBe(false);
    expect(isOwner("", "")).toBe(false);
    expect(isOwner(undefined, undefined)).toBe(false);
    expect(isOwner(undefined, "1001")).toBe(false);
  });
});
