"use server";

import { z } from "zod";
import { getCurrentUser } from "@/features/auth/session";
import { type ActionResult, fail, invalid } from "@/lib/action-result";
import { db } from "@/lib/db";
import { RateLimitError, enforceRateLimit } from "@/lib/rate-limit";
import { emailSchema, idSchema } from "@/lib/validation";

const stockAlertSchema = z.object({ productId: idSchema, email: emailSchema });

/** "Notify me about similar items" on a sold piece. */
export async function createStockAlert(input: unknown): Promise<ActionResult> {
  const parsed = stockAlertSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  try {
    await enforceRateLimit("form");
  } catch (error) {
    if (error instanceof RateLimitError) return fail("Too many attempts. Try again shortly.");
    throw error;
  }

  const product = await db.product.findUnique({
    where: { id: parsed.data.productId },
    select: { id: true },
  });
  if (!product) return fail("We couldn't find that piece.");

  const user = await getCurrentUser();
  await db.stockAlert.upsert({
    where: { email_productId: parsed.data },
    create: { ...parsed.data, userId: user?.id },
    update: {},
  });
  return { ok: true, message: "Done. We'll email you when something similar lands." };
}

const reminderSchema = z.object({ dropId: idSchema, email: emailSchema });

/** "Remind me" for an upcoming drop. */
export async function createDropReminder(input: unknown): Promise<ActionResult> {
  const parsed = reminderSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  try {
    await enforceRateLimit("form");
  } catch (error) {
    if (error instanceof RateLimitError) return fail("Too many attempts. Try again shortly.");
    throw error;
  }

  const drop = await db.drop.findUnique({
    where: { id: parsed.data.dropId },
    select: { startsAt: true },
  });
  if (!drop) return fail("We couldn't find that drop.");
  if (drop.startsAt <= new Date()) return fail("This drop is already live. Go shop it!");

  const user = await getCurrentUser();
  await db.dropReminder.upsert({
    where: { dropId_email: parsed.data },
    create: { ...parsed.data, userId: user?.id },
    update: {},
  });
  return { ok: true, message: "Reminder set. We'll email you an hour before it opens." };
}
