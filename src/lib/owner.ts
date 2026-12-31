/**
 * True only for the one GitHub account that may use the app. GitHub account ids
 * are compared because usernames can change hands. No configured owner means nobody.
 */
export function isOwner(githubId: unknown, ownerId: string | undefined): boolean {
  const owner = ownerId?.trim();
  return Boolean(owner) && typeof githubId === "string" && githubId === owner;
}
