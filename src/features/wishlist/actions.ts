"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/features/auth/session";
import { type ActionResult, fail } from "@/lib/action-result";
import { db } from "@/lib/db";
import { idSchema } from "@/lib/validation";

export async function toggleWishlist(
  productId: unknown,
): Promise<ActionResult<{ wishlisted: boolean }> | { ok: false; error: "unauthenticated" }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "unauthenticated" };

  const parsed = idSchema.safeParse(productId);
  if (!parsed.success) return fail("Unknown product.");

  const key = { userId_productId: { userId: user.id, productId: parsed.data } };
  const existing = await db.wishlistItem.findUnique({ where: key });
  if (existing) {
    await db.wishlistItem.delete({ where: key });
  } else {
    const product = await db.product.findUnique({
      where: { id: parsed.data },
      select: { id: true },
    });
    if (!product) return fail("Unknown product.");
    await db.wishlistItem.create({ data: { userId: user.id, productId: parsed.data } });
  }
  revalidatePath("/account/wishlist");
  return { ok: true, data: { wishlisted: !existing } };
}
