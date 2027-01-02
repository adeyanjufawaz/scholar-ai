"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  detailsInput,
  opportunityInput,
  recordId,
  stageInput,
} from "@/lib/validation";
import { getDb } from "./db";
import { application, opportunity } from "./db/schema";

// There is no login: anyone who can open the app can call these, so validate all input.

export type FormState = {
  ok: boolean;
  message: string;
  errors?: Record<string, string[] | undefined>;
};

const INVALID = "Check the highlighted fields.";

export async function addOpportunity(
  _previous: FormState | null,
  formData: FormData,
): Promise<FormState> {
  const parsed = opportunityInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      ok: false,
      message: INVALID,
      errors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const added = await getDb()
    .insert(opportunity)
    .values(parsed.data)
    .onConflictDoNothing({ target: opportunity.url })
    .returning({ id: opportunity.id });

  if (added.length === 0) {
    return {
      ok: false,
      message: INVALID,
      errors: { url: ["You have already added this link."] },
    };
  }

  revalidatePath("/");
  return { ok: true, message: "Opportunity added." };
}

/** True if the row pointed to was deleted (Postgres foreign key violation). */
const isMissingReference = (error: unknown) =>
  error instanceof Error && (error.cause as { code?: unknown } | undefined)?.code === "23503";

export async function trackOpportunity(
  _previous: FormState | null,
  formData: FormData,
): Promise<FormState> {
  const removed = { ok: false, message: "This listing has been removed." };
  const parsed = recordId.safeParse(formData.get("opportunityId"));
  if (!parsed.success) return removed;

  try {
    await getDb()
      .insert(application)
      .values({ opportunityId: parsed.data })
      .onConflictDoNothing({ target: application.opportunityId });
  } catch (error) {
    if (isMissingReference(error)) return removed;
    throw error;
  }

  revalidatePath("/");
  revalidatePath("/tracker");
  return { ok: true, message: "Tracked." };
}

async function saveApplication(
  parsed: z.ZodSafeParseResult<z.infer<typeof stageInput> | z.infer<typeof detailsInput>>,
): Promise<FormState> {
  if (!parsed.success) {
    return {
      ok: false,
      message: INVALID,
      errors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const { id, ...values } = parsed.data;
  const updated = await getDb()
    .update(application)
    .set(values)
    .where(eq(application.id, id))
    .returning({ id: application.id });

  if (updated.length === 0) {
    return { ok: false, message: "This application no longer exists." };
  }

  revalidatePath("/tracker");
  return { ok: true, message: "Saved." };
}

export async function updateStage(
  _previous: FormState | null,
  formData: FormData,
): Promise<FormState> {
  return saveApplication(stageInput.safeParse(Object.fromEntries(formData)));
}

export async function updateDetails(
  _previous: FormState | null,
  formData: FormData,
): Promise<FormState> {
  return saveApplication(detailsInput.safeParse(Object.fromEntries(formData)));
}
