import "server-only";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { auth } from "@/auth";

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
  if (!user) redirect(`/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return user;
}

/**
 * Admin-only pages and actions. Non-admins get a 404 rather than a 403 so the
 * admin area does not advertise itself.
 */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?callbackUrl=%2Fadmin");
  if (user.role !== "ADMIN") notFound();
  return user;
}

export function safeCallbackUrl(value: unknown, fallback = "/account"): string {
  // Only allow same-origin relative paths, never "//evil.com" or absolute URLs.
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : fallback;
}
