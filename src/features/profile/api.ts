import { unwrap } from "../../lib/apiError";
import { getSupabase } from "../../lib/supabase";

export interface Profile {
  displayName: string;
}

/** The signed-in user's profile, made by the handle_new_user trigger. */
export async function getProfile(userId: string): Promise<Profile> {
  const row = unwrap(
    await getSupabase()
      .from("profiles")
      .select("display_name")
      .eq("id", userId)
      .single(),
  );
  return { displayName: row.display_name };
}
