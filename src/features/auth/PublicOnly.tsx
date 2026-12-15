import { Navigate, Outlet, useLocation } from "react-router-dom";
import AuthLoading from "./AuthLoading";
import { destination } from "./redirect";
import { useSession } from "./useSession";

/**
 * Log in and sign up. A signed-in user, including one who just signed in
 * here, moves on to the page they wanted.
 */
export default function PublicOnly() {
  const { status } = useSession();
  const { state } = useLocation();

  if (status === "loading") return <AuthLoading />;
  if (status === "signedIn") {
    return <Navigate to={destination(state)} replace />;
  }
  return <Outlet />;
}
