import type Stripe from "stripe";
import { Prisma } from "@/generated/prisma/client";
import { expireCheckout } from "@/features/checkout/orders";
import { stripeClient, toCompletedCheckout } from "@/features/checkout/payments/stripe";
import { completeCheckout } from "@/features/checkout/service";
import { db } from "@/lib/db";

/**
 * Stripe webhook. Verifies the signature against the raw body, skips events
 * we've already processed, and delegates to the same idempotent fulfilment
 * code used everywhere else.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Webhook not configured", { status: 400 });

  const body = await request.text();
  let event: Stripe.Event;
  try {
    event = stripeClient().webhooks.constructEvent(body, signature, secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  if (await db.webhookEvent.findUnique({ where: { id: event.id } })) {
    return Response.json({ received: true, duplicate: true });
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      if (session.payment_status === "paid") await completeCheckout(toCompletedCheckout(session));
      break;
    }
    case "checkout.session.expired":
    case "checkout.session.async_payment_failed":
      await expireCheckout(db, event.data.object.id);
      break;
    default:
      // Unhandled event types are acknowledged so Stripe stops retrying them.
      break;
  }

  try {
    await db.webhookEvent.create({ data: { id: event.id, type: event.type } });
  } catch (error) {
    // A concurrent delivery already recorded it: fine, processing is idempotent.
    if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"))
      throw error;
  }
  return Response.json({ received: true });
}
