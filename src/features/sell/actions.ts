"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/features/auth/session";
import { type ActionResult, fail, invalid } from "@/lib/action-result";
import { db } from "@/lib/db";
import { UploadError, filesFrom, processAndStoreImage } from "@/lib/images";
import { RateLimitError, clientIp, enforceRateLimit } from "@/lib/rate-limit";
import { MAX_SELL_PHOTOS, sellRequestSchema } from "./schemas";

/** Works with or without an account: the shop calls back on the phone number. */
export async function submitSellRequest(formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();

  const parsed = sellRequestSchema.safeParse({
    contactName: formData.get("contactName"),
    phone: formData.get("phone"),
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
    return fail("Ajoutez au moins une photo.", { photos: ["Ajoutez au moins une photo"] });
  if (photos.length > MAX_SELL_PHOTOS) return fail(`${MAX_SELL_PHOTOS} photos maximum.`);

  try {
    await enforceRateLimit("sellRequest", user?.id ?? (await clientIp()));
  } catch (error) {
    if (error instanceof RateLimitError)
      return fail("Vous avez envoyé beaucoup de pièces ! Réessayez dans une heure.");
    throw error;
  }

  let stored;
  try {
    stored = await Promise.all(photos.map((photo) => processAndStoreImage(photo, "sell-requests")));
  } catch (error) {
    if (error instanceof UploadError) return fail(error.message, { photos: [error.message] });
    throw error;
  }

  const { askingPrice, ...data } = parsed.data;
  await db.sellRequest.create({
    data: {
      ...data,
      askingPriceMillimes: askingPrice,
      userId: user?.id,
      photos: { create: stored.map(({ key, width, height }) => ({ key, width, height })) },
    },
  });
  revalidatePath("/account/sell-requests");
  return { ok: true, message: "Merci ! On regarde ça et on vous rappelle sous 3 jours." };
}
