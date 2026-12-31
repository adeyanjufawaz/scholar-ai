/**
 * True for a remote job that lists the countries it accepts, without Nigeria.
 * The tags come from remote_tags() in collector/rules.py. Only Himalayas states
 * these limits, so remote jobs from other sources are never hidden.
 */
export function isClosedToNigeria(job: { source: string; tags: string[] }): boolean {
  return (
    job.source === "Himalayas" &&
    job.tags.includes("remote") &&
    !job.tags.includes("open to nigeria") &&
    !job.tags.includes("worldwide")
  );
}
