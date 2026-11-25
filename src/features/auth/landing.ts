/**
 * What Supabase put in the address when it sent the browser back from an email
 * link or from Google. Read once on load, because redirects drop it.
 */
export type Landing =
  /** An email link that was already used or is too old. */
  | "expired-link"
  /** Any other failed return, such as canceling at Google. */
  | "failed"
  /** A sign-in code, which only works in the browser that asked for it. */
  | "code"
  | null;

export function readLanding(search: string, hash: string): Landing {
  const query = new URLSearchParams(search);
  const fragment = new URLSearchParams(hash.replace(/^#/, ""));
  const get = (name: string) => query.get(name) ?? fragment.get(name);

  if (get("error_code") === "otp_expired") return "expired-link";
  if (get("error") || get("error_code")) return "failed";
  return query.get("code") ? "code" : null;
}

let landing = readLanding(window.location.search, window.location.hash);

export function getLanding(): Landing {
  return landing;
}

/** Called after signing in, so an old message can't come back later. */
export function clearLanding(): void {
  landing = null;
}
