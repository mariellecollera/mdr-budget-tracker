import { Navigate, Outlet, useLocation } from "react-router-dom";
import AuthLoading from "./AuthLoading";
import { rememberedPath, type FromState } from "./redirect";
import { useSession } from "./useSession";

/** Pages for signed-in users. Others go to /login and come back afterward. */
export default function RequireAuth() {
  const { status, signOutReason } = useSession();
  const { pathname, search } = useLocation();

  if (status === "loading") return <AuthLoading />;
  if (status === "signedOut") {
    // After logging out on purpose, the next login starts at the Dashboard.
    const state: FromState =
      signOutReason === "logout"
        ? {}
        : { from: rememberedPath(pathname, search) };
    return <Navigate to="/login" replace state={state} />;
  }
  return <Outlet />;
}
