"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/features/auth/session";
import { readCartId } from "@/features/cart/cart-cookie";
import { CHECKOUT_SESSION_MS } from "@/features/cart/reservation-time";
import { type ActionResult, fail, invalid } from "@/lib/action-result";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { absoluteUrl } from "@/lib/site";
import { mediaUrl } from "@/lib/storage";
import { emailSchema } from "@/lib/validation";
import { addressSchema } from "@/features/account/schemas";
import { CheckoutError, abandonCheckout, attachCheckoutSession, beginCheckout } from "./orders";
import { getPaymentProvider, mockPaymentsAllowed, paymentProviderName } from "./payments";
import { completeCheckout } from "./service";

const startSchema = z.object({ addressId: z.string().max(64).optional() });

export async function startCheckout(formData: FormData): Promise<ActionResult> {
  const parsed = startSchema.safeParse({ addressId: formData.get("addressId") || undefined });
  if (!parsed.success) return invalid(parsed.error);

  const cartId = await readCartId();
  if (!cartId) return fail("Your bag is empty.");
  const limit = await rateLimit("form", `checkout:${cartId}`);
  if (!limit.ok) return fail("Too many checkout attempts. Please wait a moment.");

  const user = await getCurrentUser();
  let shippingAddress;
  if (parsed.data.addressId && user) {
    const address = await db.address.findFirst({
      where: { id: parsed.data.addressId, userId: user.id },
    });
    if (!address) return fail("That address isn't on your account.");
    shippingAddress = {
      name: address.name,
      line1: address.line1,
      line2: address.line2,
      city: address.city,
      region: address.region,
      postalCode: address.postalCode,
      country: address.country,
    };
  }

  const provider = getPaymentProvider();
  let checkout;
  try {
    checkout = await beginCheckout(db, {
      cartId,
      userId: user?.id,
      email: user?.email ?? undefined,
      shippingAddress,
      paymentProvider: provider.name,
    });
  } catch (error) {
    if (error instanceof CheckoutError) return fail(error.message);
    throw error;
  }

  let url: string;
  try {
    const session = await provider.createCheckout({
      orderId: checkout.order.id,
      orderNumber: checkout.order.number,
      email: user?.email ?? undefined,
      items: checkout.items.map((item) => ({
        ...item,
        imageUrl: item.imageKey ? absoluteUrl(mediaUrl(item.imageKey)) : undefined,
      })),
      shippingCents: checkout.totals.shippingCents,
      collectShipping: !shippingAddress,
      successUrl: absoluteUrl("/checkout/success"),
      cancelUrl: absoluteUrl("/cart?checkout=cancelled"),
      expiresAt: new Date(Date.now() + CHECKOUT_SESSION_MS),
    });
    await attachCheckoutSession(db, checkout.order.id, session.sessionId);
    url = session.url;
  } catch (error) {
    console.error("Could not create checkout session", error);
    await abandonCheckout(db, checkout.order.id);
    return fail("We couldn't reach the payment provider. Your pieces are still held, try again.");
  }
  redirect(url);
}

const mockPaymentSchema = z.object({
  sessionId: z.string().regex(/^mock_cs_[a-f0-9]{32}$/),
  email: emailSchema,
  address: addressSchema.pick({
    name: true,
    line1: true,
    line2: true,
    city: true,
    region: true,
    postalCode: true,
    country: true,
  }),
});

/** The "Pay" button on the mock checkout page (dev/CI only). */
export async function completeMockCheckout(input: unknown): Promise<ActionResult> {
  if (paymentProviderName() !== "mock" || !mockPaymentsAllowed()) {
    return fail("Mock payments are disabled.");
  }
  const parsed = mockPaymentSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const { sessionId, email, address } = parsed.data;
  const result = await completeCheckout({
    sessionId,
    paymentIntentId: `mock_pi_${sessionId.slice(8, 24)}`,
    email,
    shippingAddress: address,
  });
  if (result.status === "not_found") return fail("This checkout session doesn't exist.");
  if (result.status === "conflict") {
    return fail("One of these pieces sold elsewhere, so we refunded you in full.");
  }
  redirect(`/checkout/success?session_id=${sessionId}`);
}
