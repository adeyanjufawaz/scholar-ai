"use client";

import { Search } from "lucide-react";
import Form from "next/form";
import { useEffect, useRef } from "react";
import type { OpportunityType } from "@/lib/constants";

const TYPING_PAUSE_MS = 300;

/** The search lives in the URL, so results can be bookmarked. */
export function OpportunitySearch({ type, search }: { type?: OpportunityType; search: string }) {
  const form = useRef<HTMLFormElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Follow the URL after Back or "Clear search", without disturbing typing.
  useEffect(() => {
    if (box.current && box.current !== document.activeElement) box.current.value = search;
  }, [search]);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <Form
      ref={form}
      action="/"
      role="search"
      replace
      scroll={false}
      onSubmit={() => clearTimeout(timer.current)}
      className="relative w-full sm:w-96"
    >
      {type && <input type="hidden" name="type" value={type} />}
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
      />
      <input
        ref={box}
        type="search"
        name="q"
        aria-label="Search opportunities"
        placeholder="Title, country or company"
        defaultValue={search}
        maxLength={100}
        onChange={() => {
          clearTimeout(timer.current);
          timer.current = setTimeout(() => form.current?.requestSubmit(), TYPING_PAUSE_MS);
        }}
        className="h-11 w-full rounded-lg bg-card pr-3 pl-11 text-base text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-marigold"
      />
    </Form>
  );
}
