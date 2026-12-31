"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  applicationInput,
  opportunityInput,
  recordId,
} from "@/lib/validation";
import { getDb } from "./db";
import { application, opportunity } from "./db/schema";
import { requireOwner } from "./session";

// Anyone can send a request to these actions, so each one must check the login first.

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
  await requireOwner();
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

export async function trackOpportunity(formData: FormData): Promise<void> {
  await requireOwner();
  const opportunityId = recordId.parse(formData.get("opportunityId"));
  await getDb()
    .insert(application)
    .values({ opportunityId })
    .onConflictDoNothing({ target: application.opportunityId });
  revalidatePath("/");
  revalidatePath("/tracker");
}

export async function updateApplication(
  _previous: FormState | null,
  formData: FormData,
): Promise<FormState> {
  await requireOwner();
  const parsed = applicationInput.safeParse(Object.fromEntries(formData));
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
