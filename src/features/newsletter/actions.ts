"use server";

import { z } from "zod";
import { type ActionResult, fail, invalid } from "@/lib/action-result";
import { db } from "@/lib/db";
import { RateLimitError, enforceRateLimit } from "@/lib/rate-limit";
import { emailSchema } from "@/lib/validation";

const schema = z.object({
  email: emailSchema,
  source: z.enum(["footer", "home", "drops"]).default("footer"),
});

export async function subscribeToNewsletter(input: unknown): Promise<ActionResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  try {
    await enforceRateLimit("form");
  } catch (error) {
    if (error instanceof RateLimitError) return fail("Too many attempts. Try again shortly.");
    throw error;
  }

  // Upsert so re-subscribing is a quiet no-op rather than an error that
  // would reveal whether an address is already on the list.
  await db.newsletterSubscriber.upsert({
    where: { email: parsed.data.email },
    create: parsed.data,
    update: {},
  });
  return { ok: true, message: "You're on the list. See you at the next drop." };
}
