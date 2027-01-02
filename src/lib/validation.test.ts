import { describe, expect, it } from "vitest";
import { detailsInput, opportunityInput, stageInput } from "./validation";

const valid = {
  type: "scholarship",
  title: " Example award ",
  url: "https://example.org/award",
  source: "Example site",
  deadline: "2027-02-28",
  funding: "Full tuition",
  tags: "Masters, uk, masters,, ",
};

describe("opportunityInput", () => {
  it("trims text and cleans tags", () => {
    const result = opportunityInput.parse(valid);
    expect(result.title).toBe("Example award");
    expect(result.tags).toEqual(["masters", "uk"]);
  });

  it("stores blank deadline and funding as null", () => {
    const result = opportunityInput.parse({ ...valid, deadline: "", funding: "  " });
    expect(result.deadline).toBeNull();
    expect(result.funding).toBeNull();
  });

  it.each(["javascript:alert(1)", "data:text/html,x", "ftp://example.org", "example.org", ""])(
    "rejects the link %j",
    (url) => {
      expect(opportunityInput.safeParse({ ...valid, url }).success).toBe(false);
    },
  );

  it("rejects impossible dates and unknown types", () => {
    expect(opportunityInput.safeParse({ ...valid, deadline: "2027-02-30" }).success).toBe(false);
    expect(opportunityInput.safeParse({ ...valid, type: "other" }).success).toBe(false);
  });
});

describe("stageInput and detailsInput", () => {
  const form = { id: "3", status: "submitted", notes: " Sent ", sentDate: "" };

  it("each keep only their own fields", () => {
    expect(stageInput.parse(form)).toEqual({ id: 3, status: "submitted" });
    expect(detailsInput.parse(form)).toEqual({ id: 3, notes: "Sent", sentDate: null });
  });

  it("reject unknown statuses and bad ids", () => {
    expect(stageInput.safeParse({ ...form, status: "maybe" }).success).toBe(false);
    expect(stageInput.safeParse({ ...form, id: "0" }).success).toBe(false);
    expect(detailsInput.safeParse({ ...form, id: "0" }).success).toBe(false);
  });
});
