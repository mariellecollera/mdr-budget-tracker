import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import * as api from "./api";
import {
  AuthContext,
  type AuthContextValue,
  type SignOutReason,
} from "./AuthContext";
import { clearLanding } from "./landing";

interface AuthState {
  /** `undefined` until Supabase has answered. */
  user: User | null | undefined;
  signOutReason: SignOutReason;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({
    user: undefined,
    signOutReason: null,
  });
  const userId = useRef<string | null>(null);
  const isLoggingOut = useRef(false);

  useEffect(() => {
    try {
      return api.onSessionChange((session) => {
        const user = session?.user ?? null;
        const previousId = userId.current;
        userId.current = user?.id ?? null;

        // Query keys don't name the user, so one account's cached rows must
        // go before another can read them.
        if (previousId && previousId !== userId.current) queryClient.clear();
        if (user) clearLanding();

        const reason = isLoggingOut.current ? "logout" : "expired";
        setState((prev) => {
          if (user) return { user, signOutReason: null };
          return {
            user,
            signOutReason: previousId ? reason : prev.signOutReason,
          };
        });
      });
    } catch (error) {
      // Without the env vars there is no session; logging in explains why.
      console.error(error);
      setState({ user: null, signOutReason: null });
    }
  }, [queryClient]);

  const signOut = useCallback(async () => {
    isLoggingOut.current = true;
    try {
      await api.signOut();
    } finally {
      isLoggingOut.current = false;
    }
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const { user, signOutReason } = state;
    return {
      status:
        user === undefined ? "loading" : user ? "signedIn" : "signedOut",
      user: user ?? null,
      isDemo: user?.app_metadata?.demo === true,
      signOutReason,
      signOut,
    };
  }, [state, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
