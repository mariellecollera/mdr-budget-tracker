/** Router state that remembers where a signed-out visitor was going. */
export interface FromState {
  from?: string;
}

/** The page to open after signing in: the one asked for, or the Dashboard. */
export function destination(state: unknown): string {
  const from = (state as FromState | null)?.from;
  // Only a path on this site. "//host" would leave it.
  return from?.startsWith("/") && !from.startsWith("//") ? from : "/";
}
