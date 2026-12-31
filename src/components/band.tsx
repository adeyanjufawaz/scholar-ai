import type { ReactNode } from "react";

/** The dark area under the header that carries each page's headline. */
export function Band({ children }: { children: ReactNode }) {
  return (
    <div className="bg-band text-band-foreground">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-8 pb-8 sm:gap-8 sm:pt-12 sm:pb-10">
        {children}
      </div>
    </div>
  );
}

export const headlineClass =
  "max-w-3xl text-4xl leading-[1.05] font-extrabold tracking-tight text-balance wrap-anywhere sm:text-5xl";

/** Same shape as a loaded page, so nothing jumps. */
export function PageSkeleton({ label }: { label: string }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <Band>
        <div aria-hidden className="flex flex-col gap-8 motion-safe:animate-pulse">
          <div className="h-12 w-3/4 rounded-lg bg-band-raised" />
          <div className="h-11 w-full rounded-lg bg-band-raised sm:w-96" />
          <div className="h-64 rounded-xl bg-band-raised" />
        </div>
      </Band>
    </div>
  );
}
