"use client";

import { Search } from "lucide-react";
import Form from "next/form";
import { useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import type { OpportunityType } from "@/lib/constants";

const TYPING_PAUSE_MS = 300;

/** Search box and eligibility filter. Both live in the URL, so the page stays linkable. */
export function OpportunitySearch({
  type,
  search,
  hideClosed,
  closedCount,
}: {
  type?: OpportunityType;
  search: string;
  hideClosed: boolean;
  closedCount: number;
}) {
  const form = useRef<HTMLFormElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const checkbox = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Follow the URL after Back or "Clear filters", without disturbing typing.
  useEffect(() => {
    if (box.current && box.current !== document.activeElement) box.current.value = search;
  }, [search]);
  useEffect(() => {
    if (checkbox.current) checkbox.current.checked = hideClosed;
  }, [hideClosed]);
  useEffect(() => () => clearTimeout(timer.current), []);

  function submit(delay: number) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => form.current?.requestSubmit(), delay);
  }

  return (
    <Form
      ref={form}
      action="/"
      role="search"
      replace
      scroll={false}
      onSubmit={() => clearTimeout(timer.current)}
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5"
    >
      {type && <input type="hidden" name="type" value={type} />}
      <div className="relative sm:w-80">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          ref={box}
          type="search"
          name="q"
          aria-label="Search opportunities"
          placeholder="Search title, country or source"
          defaultValue={search}
          maxLength={100}
          onChange={() => submit(TYPING_PAUSE_MS)}
          className="pl-9"
        />
      </div>
      {(closedCount > 0 || hideClosed) && (
        <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm pointer-coarse:min-h-11">
          <input
            ref={checkbox}
            type="checkbox"
            name="remote"
            value="eligible"
            defaultChecked={hideClosed}
            onChange={() => submit(0)}
            className="size-4 accent-primary"
          />
          Hide {closedCount} remote {closedCount === 1 ? "job that does" : "jobs that do"} not list Nigeria
        </label>
      )}
    </Form>
  );
}
