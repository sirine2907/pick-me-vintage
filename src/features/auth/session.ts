import "server-only";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { emailEnabled } from "@/lib/email/enabled";

export { safeCallbackUrl } from "./callback-url";

/** The signed-in user (deduplicated per request), or null. */
export const getCurrentUser = cache(async () => {
  // Session lookup touches the database and Auth.js uses crypto randomness,
  // so it always runs at request time rather than in a prerender.
  await connection();
  const session = await auth();
  return session?.user ?? null;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export async function requireUser(callbackUrl = "/account"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user && !emailEnabled()) notFound();
  if (!user) redirect(`/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return user;
}

/**
 * Admin-only pages and actions. Non-admins get a 404 rather than a 403 so the
 * admin area does not advertise itself.
 */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/signin/admin");
  if (!(await isAdmin(user))) notFound();
  return user;
}

/**
 * The role in the session token was copied at sign-in, so double check it in
 * the database: removing someone's admin role takes effect immediately.
 */
export const isAdmin = cache(async (user: { id: string; role: string }) => {
  if (user.role !== "ADMIN") return false;
  const row = await db.user.findUnique({ where: { id: user.id }, select: { role: true } });
  return row?.role === "ADMIN";
});
