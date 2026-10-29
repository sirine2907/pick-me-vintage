"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/features/auth/session";
import { type ActionResult, fail, invalid } from "@/lib/action-result";
import { db } from "@/lib/db";
import { UploadError, filesFrom, processAndStoreImage } from "@/lib/images";
import { RateLimitError, enforceRateLimit } from "@/lib/rate-limit";
import { MAX_SELL_PHOTOS, sellRequestSchema } from "./schemas";

export async function submitSellRequest(formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in to send us your pieces.");

  const parsed = sellRequestSchema.safeParse({
    title: formData.get("title"),
    brand: formData.get("brand"),
    category: formData.get("category"),
    size: formData.get("size"),
    era: formData.get("era") ?? "",
    condition: formData.get("condition"),
    description: formData.get("description"),
    askingPrice: formData.get("askingPrice") ?? "",
  });
  if (!parsed.success) return invalid(parsed.error);

  const photos = filesFrom(formData, "photos");
  if (photos.length === 0)
    return fail("Add at least one photo.", { photos: ["Add at least one photo"] });
  if (photos.length > MAX_SELL_PHOTOS) return fail(`Up to ${MAX_SELL_PHOTOS} photos, please.`);

  try {
    await enforceRateLimit("sellRequest", user.id);
  } catch (error) {
    if (error instanceof RateLimitError)
      return fail("You've sent a lot today! Try again in an hour.");
    throw error;
  }

  let stored;
  try {
    stored = await Promise.all(
      photos.map((photo) => processAndStoreImage(photo, `sell-requests/${user.id}`)),
    );
  } catch (error) {
    if (error instanceof UploadError) return fail(error.message, { photos: [error.message] });
    throw error;
  }

  const { askingPrice, ...data } = parsed.data;
  await db.sellRequest.create({
    data: {
      ...data,
      askingPriceCents: askingPrice,
      userId: user.id,
      photos: { create: stored.map(({ key, width, height }) => ({ key, width, height })) },
    },
  });
  revalidatePath("/account/sell-requests");
  return { ok: true, message: "Thank you! We'll review it within 3 working days." };
}
