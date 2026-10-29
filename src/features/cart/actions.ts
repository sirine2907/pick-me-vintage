"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/features/auth/session";
import { type ActionResult, fail } from "@/lib/action-result";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { idSchema } from "@/lib/validation";
import { getOrCreateCartId, readCartId } from "./cart-cookie";
import { releaseReservation, reserveProduct } from "./reservations";

const REASONS = {
  not_found: "We couldn't find that piece.",
  sold: "This piece has already found a home.",
  unavailable: "This piece isn't available yet.",
  held_by_someone_else:
    "Someone else has this in their bag right now. If they don't check out, it'll come back soon.",
} as const;

export async function addToCart(
  productId: unknown,
): Promise<ActionResult<{ expiresAt: string; alreadyHeld: boolean }>> {
  const parsed = idSchema.safeParse(productId);
  if (!parsed.success) return fail(REASONS.not_found);

  const { cartId } = await getOrCreateCartId();
  const limit = await rateLimit("cart", cartId);
  if (!limit.ok) return fail("You're moving fast! Give it a moment and try again.");

  // Upsert covers a brand-new cookie as well as a cart row that was cleaned
  // up, and attaches the cart to the shopper once they sign in.
  const user = await getCurrentUser();
  await db.cart.upsert({
    where: { id: cartId },
    create: { id: cartId, userId: user?.id },
    update: user ? { userId: user.id } : {},
  });

  const result = await reserveProduct(db, { productId: parsed.data, cartId });
  revalidatePath("/cart");
  if (!result.ok) return fail(REASONS[result.reason]);
  return {
    ok: true,
    message: result.alreadyHeld
      ? "Already in your bag."
      : "Added to your bag. It's yours for 15 minutes.",
    data: { expiresAt: result.expiresAt.toISOString(), alreadyHeld: result.alreadyHeld },
  };
}

export async function removeFromCart(productId: unknown): Promise<ActionResult> {
  const parsed = idSchema.safeParse(productId);
  const cartId = await readCartId();
  if (!parsed.success || !cartId) return fail("That piece isn't in your bag.");

  const removed = await releaseReservation(db, { productId: parsed.data, cartId });
  revalidatePath("/cart");
  return removed
    ? { ok: true, message: "Removed from your bag. It's back on the rail." }
    : fail("That piece is already in checkout or no longer held.");
}
