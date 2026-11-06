"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { type ActionResult, fail, invalid } from "@/lib/action-result";
import { emailEnabled } from "@/lib/email/enabled";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { emailSchema } from "@/lib/validation";
import { safeCallbackUrl } from "./session";

const schema = z.object({ email: emailSchema, callbackUrl: z.string().max(300).optional() });

export async function requestMagicLink(input: unknown): Promise<ActionResult> {
  if (!emailEnabled()) return fail("La connexion par email n'est pas encore disponible.");
  const parsed = schema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  // Two limits: per IP (stops spraying addresses) and per address (stops
  // flooding one inbox from many IPs).
  const [byIp, byEmail] = await Promise.all([
    rateLimit("signIn", await clientIp()),
    rateLimit("signInEmail", parsed.data.email),
  ]);
  if (!byIp.ok || !byEmail.ok) {
    return fail("Trop de demandes de lien. Patientez quelques minutes avant de réessayer.");
  }

  try {
    await signIn("email", {
      email: parsed.data.email,
      redirectTo: safeCallbackUrl(parsed.data.callbackUrl),
      redirect: false,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail("Impossible d'envoyer le lien de connexion. Merci de réessayer.");
    }
    throw error;
  }
  redirect("/signin/check-email");
}

const passwordSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Indiquez votre mot de passe").max(200),
});

/** Admin sign-in with email + password. */
export async function signInWithPassword(input: unknown): Promise<ActionResult> {
  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const limit = await rateLimit("passwordSignIn", await clientIp());
  if (!limit.ok) return fail("Trop de tentatives. Réessayez dans un quart d'heure.");

  try {
    // On success this throws Next's redirect, which must not be caught here.
    await signIn("password", { ...parsed.data, redirectTo: "/admin" });
  } catch (error) {
    if (error instanceof AuthError) return fail("Email ou mot de passe incorrect.");
    throw error;
  }
  return { ok: true };
}

export async function signInWithGoogle(callbackUrl: unknown) {
  await signIn("google", { redirectTo: safeCallbackUrl(callbackUrl) });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
