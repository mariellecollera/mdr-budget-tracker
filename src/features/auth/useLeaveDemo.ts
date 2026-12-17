import { useNavigate } from "react-router-dom";
import { useToast } from "../../context/ToastContext";
import { useSession } from "./useSession";

/** Ends the demo session and opens Log In or Sign Up. */
export function useLeaveDemo() {
  const { signOut } = useSession();
  const { showToast } = useToast();
  const navigate = useNavigate();

  return async function leaveDemo(to: "/login" | "/signup"): Promise<boolean> {
    try {
      await signOut();
      // Signing out sends the page to /login first; this picks the right one.
      navigate(to, { replace: true });
      return true;
    } catch {
      showToast("Couldn't leave the demo. Try again.");
      return false;
    }
  };
}
