"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/session";
import { readCartId } from "@/features/cart/cart-cookie";
import { type ActionResult, fail, invalid } from "@/lib/action-result";
import { db } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { CheckoutError, extendHoldsForCheckout, placeOrder } from "./orders";
import { LAST_ORDER_COOKIE } from "./last-order";
import { sendOrderEmails } from "./notifications";
import { checkoutSchema } from "./schemas";

/** "Commander" button in the bag: gives the shopper time to fill the form. */
export async function goToCheckout(): Promise<ActionResult> {
  const cartId = await readCartId();
  if (!cartId) return fail("Votre panier est vide.");
  const count = await extendHoldsForCheckout(db, cartId);
  const held = await db.reservation.count({ where: { cartId, expiresAt: { gt: new Date() } } });
  if (count === 0 && held === 0) return fail("Votre panier est vide, ou la réservation a expiré.");
  redirect("/checkout");
}

export async function submitOrder(input: unknown): Promise<ActionResult> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const data = parsed.data;

  const cartId = await readCartId();
  if (!cartId) return fail("Votre panier est vide.");

  // Cash on delivery invites fake orders, so cap them per IP and per phone.
  const [byIp, byPhone] = await Promise.all([
    rateLimit("order", await clientIp()),
    rateLimit("orderPhone", data.phone),
  ]);
  if (!byIp.ok || !byPhone.ok) {
    return fail("Vous avez déjà passé plusieurs commandes. Contactez-nous pour en ajouter une.");
  }

  const user = await getCurrentUser();
  let order;
  try {
    order = await placeOrder(db, {
      cartId,
      userId: user?.id,
      customerName: data.name,
      phone: data.phone,
      email: data.email ?? user?.email ?? null,
      note: data.note,
      address: {
        name: data.name,
        phone: data.phone,
        governorate: data.governorate,
        city: data.city,
        line1: data.line1,
        line2: data.line2,
        postalCode: data.postalCode,
      },
    });
  } catch (error) {
    if (error instanceof CheckoutError) return fail(error.message);
    throw error;
  }

  await sendOrderEmails(order.id).catch((error) => console.error("Order emails failed", error));

  // Lets this browser see the confirmation page without typing the phone again.
  (await cookies()).set(LAST_ORDER_COOKIE, order.number, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  redirect(`/checkout/success?order=${order.number}`);
}
