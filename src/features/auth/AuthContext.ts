import type { User } from "@supabase/supabase-js";
import { createContext } from "react";

export type AuthStatus = "loading" | "signedIn" | "signedOut";

/** Why the last session ended: the user logged out, or it just stopped. */
export type SignOutReason = "logout" | "expired" | null;

export interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  /** The shared demo account, which can look but not change anything. */
  isDemo: boolean;
  signOutReason: SignOutReason;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);
