"use client";

import { startTransition, useActionState } from "react";
import { errorProps, FormField, selectClass } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  APPLICATION_STATUSES,
  STATUS_LABELS,
  type ApplicationStatus,
} from "@/lib/constants";
import { updateApplication } from "@/server/actions";

export function ApplicationForm({
  id,
  status,
  notes,
  sentDate,
}: {
  id: number;
  status: ApplicationStatus;
  notes: string;
  sentDate: string | null;
}) {
  const [state, action, pending] = useActionState(updateApplication, null);
  const errors = state?.errors;
  const field = (name: string) => `${name}-${id}`;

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
      <input type="hidden" name="id" value={id} />
      <FormField id={field("status")} label="Status" errors={errors?.status}>
        <select
          id={field("status")}
          name="status"
          defaultValue={status}
          className={selectClass}
          {...errorProps(field("status"), errors?.status)}
        >
          {APPLICATION_STATUSES.map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value]}
            </option>
          ))}
        </select>
      </FormField>
      <FormField id={field("sentDate")} label="Date sent" errors={errors?.sentDate}>
        <Input
          id={field("sentDate")}
          name="sentDate"
          type="date"
          defaultValue={sentDate ?? ""}
          {...errorProps(field("sentDate"), errors?.sentDate)}
        />
      </FormField>
      <div className="sm:col-span-2">
        <FormField id={field("notes")} label="Notes" errors={errors?.notes}>
          <Textarea
            id={field("notes")}
            name="notes"
            defaultValue={notes}
            {...errorProps(field("notes"), errors?.notes)}
          />
        </FormField>
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save"}
        </Button>
        <p role="status" className={state?.ok ? "text-sm" : "text-sm text-urgent"}>
          {pending ? "" : state?.message}
        </p>
      </div>
    </form>
  );
}
