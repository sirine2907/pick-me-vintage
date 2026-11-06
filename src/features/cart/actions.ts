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
  not_found: "Pièce introuvable.",
  sold: "Cette pièce a déjà trouvé preneur.",
  unavailable: "Cette pièce n'est pas encore en vente.",
  held_by_someone_else:
    "Quelqu'un l'a dans son panier en ce moment. Si la commande n'est pas passée, elle revient bientôt.",
} as const;

export async function addToCart(
  productId: unknown,
): Promise<ActionResult<{ expiresAt: string; alreadyHeld: boolean }>> {
  const parsed = idSchema.safeParse(productId);
  if (!parsed.success) return fail(REASONS.not_found);

  const { cartId } = await getOrCreateCartId();
  const limit = await rateLimit("cart", cartId);
  if (!limit.ok) return fail("Doucement ! Réessayez dans un instant.");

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
      ? "Déjà dans votre panier."
      : "Ajoutée au panier. Elle est à vous pendant 15 minutes.",
    data: { expiresAt: result.expiresAt.toISOString(), alreadyHeld: result.alreadyHeld },
  };
}

export async function removeFromCart(productId: unknown): Promise<ActionResult> {
  const parsed = idSchema.safeParse(productId);
  const cartId = await readCartId();
  if (!parsed.success || !cartId) return fail("Cette pièce n'est pas dans votre panier.");

  const removed = await releaseReservation(db, { productId: parsed.data, cartId });
  revalidatePath("/cart");
  return removed
    ? { ok: true, message: "Retirée du panier. Elle est de nouveau en vente." }
    : fail("Cette pièce n'est plus réservée pour vous.");
}
