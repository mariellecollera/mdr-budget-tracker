export const MIN_PASSWORD_LENGTH = 8;
export const MAX_NAME_LENGTH = 40;

export function emailError(email: string): string | undefined {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ? undefined
    : "Enter a valid email address";
}

/** For choosing a password. Logging in only needs one to be there. */
export function newPasswordError(password: string): string | undefined {
  return password.length >= MIN_PASSWORD_LENGTH
    ? undefined
    : `Use at least ${MIN_PASSWORD_LENGTH} characters`;
}

export function displayNameError(name: string): string | undefined {
  const length = name.trim().length;
  if (length === 0) return "Enter a display name";
  if (length > MAX_NAME_LENGTH) {
    return `Use ${MAX_NAME_LENGTH} characters or fewer`;
  }
  return undefined;
}

/** The errors that are set, or `null` when every field passed. */
export function collectErrors<K extends string>(
  errors: Record<K, string | undefined>,
): Partial<Record<K, string>> | null {
  const found = Object.entries(errors).filter(([, message]) => message);
  return found.length
    ? (Object.fromEntries(found) as Partial<Record<K, string>>)
    : null;
}
