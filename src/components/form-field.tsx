import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";

export const selectClass =
  "h-9 w-full rounded-lg border border-input bg-card px-2.5 text-base pointer-coarse:h-11 md:text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

/** Attributes that connect an input to its FormField error message. */
export function errorProps(id: string, errors?: string[]) {
  return errors?.length
    ? { "aria-invalid": true, "aria-describedby": `${id}-error` }
    : {};
}

export function FormField({
  id,
  label,
  errors,
  children,
}: {
  id: string;
  label: string;
  errors?: string[];
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {errors?.length ? (
        <p id={`${id}-error`} className="text-sm text-urgent">
          {errors[0]}
        </p>
      ) : null}
    </div>
  );
}
