import "server-only";
import { getCurrentUser, isAdmin } from "@/features/auth/session";

/** For server actions: returns the admin, or null so the action can fail gracefully. */
export async function getAdmin() {
  const user = await getCurrentUser();
  return user && (await isAdmin(user)) ? user : null;
}
