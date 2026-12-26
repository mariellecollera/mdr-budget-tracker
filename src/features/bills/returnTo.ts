import { useLocation } from "react-router-dom";
import { destination } from "../auth/redirect";

/** Where the reader came from, or the Bills list. */
export function useBillsReturnTo(): { path: string; label: string } {
  const { state } = useLocation();
  const from = destination(state);
  // `destination` falls back to "/", which is also a real place to come from.
  const known = (state as { from?: string } | null)?.from !== undefined;
  const path = known ? from : "/bills";
  return {
    path,
    label: path === "/" ? "Back to Home" : "Back to Bills",
  };
}
