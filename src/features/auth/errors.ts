const TOO_MANY = "Too many attempts. Try again in a few minutes.";
const LINK_EXPIRED = "This reset link has expired. Request a new one.";

const MESSAGES: Record<string, string> = {
  // Never says which of the two was wrong.
  invalid_credentials: "That email and password don't match.",
  email_not_confirmed:
    "Confirm your email first. Check your inbox for the link.",
  over_request_rate_limit: TOO_MANY,
  over_email_send_rate_limit: TOO_MANY,
  same_password: "Choose a password you haven't used here before.",
  weak_password: "Choose a stronger password.",
  session_not_found: LINK_EXPIRED,
};

/** What happened and what to do next, for a failed auth request. */
export function authErrorMessage(error: unknown): string {
  const { code, status, name, message } = (error ?? {}) as {
    code?: string;
    status?: number;
    name?: string;
    message?: string;
  };

  if (code && MESSAGES[code]) return MESSAGES[code];
  if (status === 429) return TOO_MANY;
  if (name === "AuthSessionMissingError") return LINK_EXPIRED;
  if (name === "AuthRetryableFetchError") {
    return "Couldn't reach MDR. Check your connection and try again.";
  }
  // The app's own setup messages are already written for people.
  if (name === "Error" && message) return message;
  return "Something went wrong. Try again.";
}
