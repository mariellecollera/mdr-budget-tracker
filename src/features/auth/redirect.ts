/** Router state that remembers where a signed-out visitor was going. */
export interface FromState {
  from?: string;
}

/** What Supabase adds to an address when an email link or Google returns. */
const AUTH_PARAMS = ["code", "error", "error_code", "error_description"];

/** The path and query to come back to, without the leftovers of a sign-in. */
export function rememberedPath(pathname: string, search: string): string {
  const params = new URLSearchParams(search);
  if (!AUTH_PARAMS.some((name) => params.has(name))) {
    return `${pathname}${search}`;
  }
  for (const name of AUTH_PARAMS) params.delete(name);
  const rest = params.toString();
  return rest ? `${pathname}?${rest}` : pathname;
}

/** The page to open after signing in: the one asked for, or the Dashboard. */
export function destination(state: unknown): string {
  const from = (state as FromState | null)?.from;
  // Only a path on this site. "//host" would leave it.
  return from?.startsWith("/") && !from.startsWith("//") ? from : "/";
}
