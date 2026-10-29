"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { type ActionResult, fail, invalid } from "@/lib/action-result";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { emailSchema } from "@/lib/validation";
import { safeCallbackUrl } from "./session";

const schema = z.object({ email: emailSchema, callbackUrl: z.string().max(300).optional() });

export async function requestMagicLink(input: unknown): Promise<ActionResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  // Two limits: per IP (stops spraying addresses) and per address (stops
  // flooding one inbox from many IPs).
  const [byIp, byEmail] = await Promise.all([
    rateLimit("signIn", await clientIp()),
    rateLimit("signInEmail", parsed.data.email),
  ]);
  if (!byIp.ok || !byEmail.ok) {
    return fail("Too many sign-in links requested. Please wait a few minutes and try again.");
  }

  try {
    await signIn("email", {
      email: parsed.data.email,
      redirectTo: safeCallbackUrl(parsed.data.callbackUrl),
      redirect: false,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail("We couldn't send a sign-in link. Please try again.");
    }
    throw error;
  }
  redirect("/signin/check-email");
}

export async function signInWithGoogle(callbackUrl: unknown) {
  await signIn("google", { redirectTo: safeCallbackUrl(callbackUrl) });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
