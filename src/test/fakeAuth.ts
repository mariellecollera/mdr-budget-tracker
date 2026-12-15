import type { Session } from "@supabase/supabase-js";
import { vi } from "vitest";

export function fakeSession(
  overrides: { id?: string; email?: string; demo?: boolean } = {},
): Session {
  const { id = "user-1", email = "mark@example.com", demo } = overrides;
  return {
    user: { id, email, app_metadata: demo ? { demo: true } : {} },
  } as unknown as Session;
}

type AuthResult = { error: (Error & { code?: string }) | null };

const done = async (): Promise<AuthResult> => ({ error: null });

/**
 * A stand-in for `supabase.auth`. It starts with the given session, and
 * signing in or out tells the listeners, as Supabase does. Every method is a
 * spy, so a test can check its arguments or make it fail once.
 */
export function fakeAuth(initial: Session | null = null) {
  let session = initial;
  const listeners = new Set<(event: string, next: Session | null) => void>();

  /** Changes the session from outside, as another tab or an expiry would. */
  function setSession(next: Session | null) {
    session = next;
    for (const listener of listeners) {
      listener(next ? "SIGNED_IN" : "SIGNED_OUT", next);
    }
  }

  const auth = {
    onAuthStateChange(
      listener: (event: string, next: Session | null) => void,
    ) {
      listeners.add(listener);
      listener("INITIAL_SESSION", session);
      return {
        data: {
          subscription: { unsubscribe: () => listeners.delete(listener) },
        },
      };
    },
    signInWithPassword: vi.fn(
      async (credentials: { email: string; password: string }) => {
        setSession(fakeSession({ email: credentials.email }));
        return { error: null } as AuthResult;
      },
    ),
    signOut: vi.fn<(options: unknown) => Promise<AuthResult>>(async () => {
      setSession(null);
      return { error: null };
    }),
    signUp: vi.fn(done),
    resend: vi.fn(done),
    signInWithOAuth: vi.fn(done),
    resetPasswordForEmail: vi.fn(done),
    updateUser: vi.fn(done),
  };

  return { auth, setSession };
}

/** The error Supabase returns, with its machine-readable code. */
export function authError(code: string): Error & { code: string } {
  return Object.assign(new Error(code), { name: "AuthApiError", code });
}
