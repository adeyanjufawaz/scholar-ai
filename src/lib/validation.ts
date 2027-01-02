import { z } from "zod";
import { APPLICATION_STATUSES, OPPORTUNITY_TYPES } from "./constants";

const emptyToNull = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? null : value;

const optionalDate = z.preprocess(
  emptyToNull,
  z.iso.date("Enter a valid date").nullable(),
);

// Only web links, so a stored value can never become a javascript: link.
const webUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => {
    try {
      return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }, "Enter a full link starting with http:// or https://")
  .transform((value) => {
    // Refinement failures still reach this transform, so do not assume validity.
    try {
      return new URL(value).href;
    } catch {
      return value;
    }
  });

const tags = z
  .string()
  .max(500)
  .transform((value) => [
    ...new Set(
      value
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
    ),
  ]);

export const opportunityInput = z.object({
  type: z.enum(OPPORTUNITY_TYPES),
  title: z.string().trim().min(1, "Enter a title").max(300),
  url: webUrl,
  source: z.string().trim().min(1, "Enter where you found it").max(200),
  deadline: optionalDate,
  funding: z.preprocess(emptyToNull, z.string().trim().max(500).nullable()),
  tags,
});

export const recordId = z.coerce.number().int().positive().max(2_147_483_647);

// The stage and the details are saved separately, so one never overwrites the other.
export const stageInput = z.object({
  id: recordId,
  status: z.enum(APPLICATION_STATUSES),
});

export const detailsInput = z.object({
  id: recordId,
  notes: z.string().trim().max(5000),
  sentDate: optionalDate,
});
