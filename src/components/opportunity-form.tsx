"use client";

import { startTransition, useActionState } from "react";
import { errorProps, FormField, selectClass } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OPPORTUNITY_TYPES, TYPE_LABELS } from "@/lib/constants";
import { addOpportunity, type FormState } from "@/server/actions";

export function OpportunityForm({ onAdded }: { onAdded: () => void }) {
  const [state, action, pending] = useActionState(
    async (previous: FormState | null, data: FormData) => {
      const result = await addOpportunity(previous, data);
      if (result.ok) onAdded();
      return result;
    },
    null,
  );

  const errors = state?.errors;

  return (
    <form
      action={action}
      // Dispatching by hand stops React clearing the fields after an error.
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      noValidate
      className="grid gap-4 sm:grid-cols-2"
    >
      <FormField id="title" label="Title" errors={errors?.title}>
        <Input id="title" name="title" required {...errorProps("title", errors?.title)} />
      </FormField>
      <FormField id="type" label="Type" errors={errors?.type}>
        <select id="type" name="type" className={selectClass} {...errorProps("type", errors?.type)}>
          {OPPORTUNITY_TYPES.map((type) => (
            <option key={type} value={type}>
              {TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </FormField>
      <FormField id="url" label="Link" errors={errors?.url}>
        <Input id="url" name="url" type="url" placeholder="https://" required {...errorProps("url", errors?.url)} />
      </FormField>
      <FormField id="source" label="Source" errors={errors?.source}>
        <Input id="source" name="source" placeholder="Where you found it" required {...errorProps("source", errors?.source)} />
      </FormField>
      <FormField id="deadline" label="Deadline (blank if unconfirmed)" errors={errors?.deadline}>
        <Input id="deadline" name="deadline" type="date" {...errorProps("deadline", errors?.deadline)} />
      </FormField>
      <FormField id="funding" label="Funding (blank if unconfirmed)" errors={errors?.funding}>
        <Input id="funding" name="funding" placeholder="e.g. Tuition and stipend" {...errorProps("funding", errors?.funding)} />
      </FormField>
      <FormField id="tags" label="Tags (separated by commas)" errors={errors?.tags}>
        <Input id="tags" name="tags" placeholder="masters, uk" {...errorProps("tags", errors?.tags)} />
      </FormField>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Adding..." : "Add opportunity"}
        </Button>
        <p role="status" className="text-sm text-urgent">
          {pending || state?.ok ? "" : state?.message}
        </p>
      </div>
    </form>
  );
}
