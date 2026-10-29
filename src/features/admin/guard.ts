import "server-only";
import { getCurrentUser } from "@/features/auth/session";

/** For server actions: returns the admin, or null so the action can fail gracefully. */
export async function getAdmin() {
  const user = await getCurrentUser();
  return user?.role === "ADMIN" ? user : null;
}
