import type { Session } from "@supabase/supabase-js";
import { getSupabase } from "../../lib/supabase";

/** An absolute URL on this site, for Supabase to send the browser back to. */
function siteUrl(path: string): string {
  return `${window.location.origin}${path}`;
}

function check({ error }: { error: Error | null }): void {
  if (error) throw error;
}

/**
 * Calls back with the saved session right away, then on every change. Returns
 * the function that stops listening.
 */
export function onSessionChange(
  callback: (session: Session | null) => void,
): () => void {
  const { data } = getSupabase().auth.onAuthStateChange((_event, session) =>
    callback(session),
  );
  return () => data.subscription.unsubscribe();
}

export async function signInWithPassword(
  email: string,
  password: string,
): Promise<void> {
  check(await getSupabase().auth.signInWithPassword({ email, password }));
}

/**
 * Creates the account. Supabase sends a confirmation email, and answers the
 * same way when the address already has an account.
 */
export async function signUp(input: {
  displayName: string;
  email: string;
  password: string;
}): Promise<void> {
  check(
    await getSupabase().auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        // The handle_new_user trigger reads this name.
        data: { display_name: input.displayName },
        emailRedirectTo: siteUrl("/"),
      },
    }),
  );
}

export async function resendConfirmation(email: string): Promise<void> {
  check(
    await getSupabase().auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: siteUrl("/") },
    }),
  );
}

/** Leaves the app for Google, which returns to `path` on this site. */
export async function signInWithGoogle(path: string): Promise<void> {
  check(
    await getSupabase().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: siteUrl(path) },
    }),
  );
}

/**
 * Signs in to the shared demo account. Its password ships with the app on
 * purpose: the database stops that account from changing anything.
 */
export async function signInToDemo(): Promise<void> {
  const email = import.meta.env.VITE_DEMO_EMAIL;
  const password = import.meta.env.VITE_DEMO_PASSWORD;
  if (!email || !password) {
    throw new Error("The demo isn't set up yet.");
  }
  await signInWithPassword(email, password);
}

export async function sendResetLink(email: string): Promise<void> {
  check(
    await getSupabase().auth.resetPasswordForEmail(email, {
      redirectTo: siteUrl("/reset-password?step=new"),
    }),
  );
}

export async function updatePassword(password: string): Promise<void> {
  check(await getSupabase().auth.updateUser({ password }));
}

/**
 * Ends this browser's session only, so one demo visitor logging out doesn't
 * sign the others out.
 */
export async function signOut(): Promise<void> {
  check(await getSupabase().auth.signOut({ scope: "local" }));
}
