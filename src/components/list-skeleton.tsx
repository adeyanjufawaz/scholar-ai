/** Placeholder with the shape of the list, so the page does not jump when it loads. */
export function ListSkeleton({ label }: { label: string }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden className="divide-y rounded-xl border bg-card motion-safe:animate-pulse">
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="flex gap-6 p-5">
            <div className="hidden h-5 w-32 rounded bg-muted sm:block" />
            <div className="flex flex-1 flex-col gap-3">
              <div className="h-5 w-3/4 rounded bg-muted" />
              <div className="h-4 w-1/2 rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
