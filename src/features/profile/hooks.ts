import { useQuery } from "@tanstack/react-query";
import { useSession } from "../auth/useSession";
import { getProfile } from "./api";

/**
 * The signed-in user's name and email. Until the profile loads, the name is
 * the first part of the email.
 */
export function useCurrentUser() {
  const { user } = useSession();
  const id = user?.id ?? "";
  const profile = useQuery({
    queryKey: ["profile", id],
    queryFn: () => getProfile(id),
    enabled: id !== "",
  });
  const email = user?.email ?? "";

  return {
    email,
    name: profile.data?.displayName ?? (email.split("@")[0] || "Refiner"),
  };
}
