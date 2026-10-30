import Stripe from "stripe";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { POST as stripeWebhook } from "@/app/api/webhooks/stripe/route";
import { reserveProduct } from "@/features/cart/reservations";
import {
  CheckoutError,
  attachCheckoutSession,
  beginCheckout,
  expireCheckout,
  fulfillOrder,
} from "@/features/checkout/orders";
import { db } from "@/lib/db";
import { createCart, createProduct, resetDatabase } from "../support/factories";

beforeEach(resetDatabase);
afterAll(() => db.$disconnect());

async function bagWith(prices: number[]) {
  const cart = await createCart();
  const products = await Promise.all(prices.map((priceCents) => createProduct({ priceCents })));
  for (const p of products) await reserveProduct(db, { productId: p.id, cartId: cart.id });
  return { cart, products };
}

async function checkoutBag(prices: number[], sessionId = `cs_test_${crypto.randomUUID()}`) {
  const { cart, products } = await bagWith(prices);
  const result = await beginCheckout(db, { cartId: cart.id, paymentProvider: "stripe" });
  await attachCheckoutSession(db, result.order.id, sessionId);
  return { cart, products, sessionId, ...result };
}

const paid = (sessionId: string) => ({
  sessionId,
  paymentIntentId: "pi_test_123",
  email: "buyer@example.com",
  shippingAddress: {
    name: "Buyer",
    line1: "1 Test St",
    city: "Portland",
    postalCode: "97209",
    country: "US",
  },
});

describe("beginCheckout", () => {
  it("snapshots prices into a pending order and extends the holds past the payment window", async () => {
    const { order, totals, cart } = await checkoutBag([4500, 3000]);
    expect(order.status).toBe("PENDING");
    expect(totals).toMatchObject({ subtotalCents: 7500, shippingCents: 695, totalCents: 8195 });
    const holds = await db.reservation.findMany({ where: { cartId: cart.id } });
    expect(holds.every((h) => h.orderId === order.id)).toBe(true);
    const minutesLeft = (holds[0].expiresAt.getTime() - Date.now()) / 60_000;
    expect(minutesLeft).toBeGreaterThan(30);
  });

  it("refuses an empty or fully expired bag", async () => {
    const cart = await createCart();
    await expect(beginCheckout(db, { cartId: cart.id, paymentProvider: "mock" })).rejects.toThrow(
      CheckoutError,
    );
  });
});

describe("fulfillOrder", () => {
  it("marks every piece sold, clears the holds and records the payment", async () => {
    const { sessionId, products, order } = await checkoutBag([4500, 12000]);
    const result = await fulfillOrder(db, paid(sessionId));
    expect(result).toEqual({ status: "fulfilled", orderId: order.id });

    const after = await db.product.findMany({ where: { id: { in: products.map((p) => p.id) } } });
    expect(after.every((p) => p.status === "SOLD" && p.soldAt)).toBe(true);
    expect(await db.reservation.count()).toBe(0);
    const saved = await db.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(saved).toMatchObject({
      status: "PAID",
      paymentIntentId: "pi_test_123",
      email: "buyer@example.com",
    });
    expect(saved.shippingAddress).toMatchObject({ city: "Portland" });
  });

  it("is idempotent: a second delivery changes nothing", async () => {
    const { sessionId } = await checkoutBag([4500]);
    await fulfillOrder(db, paid(sessionId));
    const second = await fulfillOrder(db, paid(sessionId));
    expect(second.status).toBe("already_fulfilled");
  });

  it("rolls back and flags a refund if a piece was sold elsewhere meanwhile", async () => {
    const { sessionId, products, order } = await checkoutBag([4500, 3000]);
    await db.product.update({ where: { id: products[1].id }, data: { status: "SOLD" } });

    const result = await fulfillOrder(db, paid(sessionId));
    expect(result).toEqual({
      status: "conflict",
      orderId: order.id,
      paymentIntentId: "pi_test_123",
    });
    // The other piece was NOT sold: the transaction rolled back as a whole.
    expect((await db.product.findUniqueOrThrow({ where: { id: products[0].id } })).status).toBe(
      "AVAILABLE",
    );
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("REFUNDED");
  });

  it("won't sell a piece another shopper now holds after a late payment", async () => {
    const { sessionId, products, cart } = await checkoutBag([4500]);
    // The session expired, the hold was released and someone else grabbed it.
    await db.reservation.deleteMany({ where: { cartId: cart.id } });
    const other = await createCart();
    await reserveProduct(db, { productId: products[0].id, cartId: other.id });

    const result = await fulfillOrder(db, paid(sessionId));
    expect(result.status).toBe("conflict");
    expect((await db.product.findUniqueOrThrow({ where: { id: products[0].id } })).status).toBe(
      "AVAILABLE",
    );
  });

  it("returns not_found for an unknown session", async () => {
    expect(await fulfillOrder(db, paid("cs_unknown"))).toEqual({ status: "not_found" });
  });
});

describe("expireCheckout", () => {
  it("releases the pieces back to the rail", async () => {
    const { sessionId, order } = await checkoutBag([4500]);
    expect(await expireCheckout(db, sessionId)).toBe(true);
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("EXPIRED");
    expect(await db.reservation.count()).toBe(0);
    expect(await expireCheckout(db, sessionId)).toBe(false);
  });
});

describe("Stripe webhook route", () => {
  const stripe = new Stripe("sk_test_integration_dummy");
  const secret = process.env.STRIPE_WEBHOOK_SECRET!;

  function signedRequest(event: object, signingSecret = secret) {
    const payload = JSON.stringify(event);
    const header = stripe.webhooks.generateTestHeaderString({ payload, secret: signingSecret });
    return new Request("http://localhost/api/webhooks/stripe", {
      method: "POST",
      headers: { "stripe-signature": header, "content-type": "application/json" },
      body: payload,
    });
  }

  function completedEvent(sessionId: string, eventId = `evt_${crypto.randomUUID()}`) {
    return {
      id: eventId,
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: sessionId,
          object: "checkout.session",
          payment_status: "paid",
          payment_intent: "pi_test_webhook",
          customer_details: { email: "hook@example.com" },
          customer_email: null,
          collected_information: {
            shipping_details: {
              name: "Hook Buyer",
              address: {
                line1: "2 Hook Rd",
                line2: null,
                city: "Seattle",
                state: "WA",
                postal_code: "98101",
                country: "US",
              },
            },
          },
        },
      },
    };
  }

  it("rejects requests with a bad signature", async () => {
    const response = await stripeWebhook(signedRequest(completedEvent("cs_x"), "whsec_wrong"));
    expect(response.status).toBe(400);
  });

  it("fulfils the order on checkout.session.completed and ignores duplicates", async () => {
    const { sessionId, order, products } = await checkoutBag([5000]);
    const event = completedEvent(sessionId);

    const first = await stripeWebhook(signedRequest(event));
    expect(first.status).toBe(200);
    const saved = await db.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(saved).toMatchObject({
      status: "PAID",
      email: "hook@example.com",
      paymentIntentId: "pi_test_webhook",
    });
    expect(saved.shippingAddress).toMatchObject({ city: "Seattle", region: "WA" });
    expect((await db.product.findUniqueOrThrow({ where: { id: products[0].id } })).status).toBe(
      "SOLD",
    );
    expect(saved.emailSentAt).not.toBeNull();

    const duplicate = await stripeWebhook(signedRequest(event));
    expect(await duplicate.json()).toEqual({ received: true, duplicate: true });
  });

  it("releases holds on checkout.session.expired", async () => {
    const { sessionId, order } = await checkoutBag([5000]);
    const response = await stripeWebhook(
      signedRequest({
        id: `evt_${crypto.randomUUID()}`,
        object: "event",
        type: "checkout.session.expired",
        data: { object: { id: sessionId, object: "checkout.session" } },
      }),
    );
    expect(response.status).toBe(200);
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("EXPIRED");
    expect(await db.reservation.count()).toBe(0);
  });
});
