import { ApiError } from "./apiError";

export const DEMO_MESSAGE =
  "The demo is read-only. Sign up to save your own data.";

/** What happened and what to do next, for a failed save or delete. */
export function saveErrorMessage(error: unknown, isDemo: boolean): string {
  // The database refuses every demo write, with a different error for each
  // kind, so the account decides the message.
  if (isDemo) return DEMO_MESSAGE;

  if (error instanceof ApiError) {
    if (error.status === 0 || error.status >= 500) {
      return "Couldn't reach MDR. Check your connection and try again.";
    }
    if (error.status === 429) {
      return "Too many attempts. Try again in a few minutes.";
    }
    if (error.code === "23514") {
      return "Some details aren't valid. Check the fields and try again.";
    }
    // 42501: refused by security rules. PGRST116: no row was changed.
    if (error.code === "42501" || error.code === "PGRST116") {
      return "You can't change this item.";
    }
  }
  return "Something went wrong. Try again.";
}
