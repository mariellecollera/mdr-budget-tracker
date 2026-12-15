import { useContext } from "react";
import { AuthContext } from "./AuthContext";

/** Who is signed in, and how to sign out. */
export function useSession() {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error("useSession() must be used inside an <AuthProvider>");
  }

  return context;
}
