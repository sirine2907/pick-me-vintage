import Stripe from "stripe";
import type { CheckoutInput, CompletedCheckout, PaymentProvider, ShippingAddress } from "./types";

const SHIPPING_COUNTRIES: Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[] =
  ["US", "CA", "GB", "IE", "FR", "DE", "NL", "BE", "ES", "IT", "AU"];

let client: Stripe | undefined;

/** Stripe client, refusing anything but a test-mode key. */
export function stripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  if (!key.startsWith("sk_test_") && !key.startsWith("rk_test_")) {
    throw new Error("Second Bloom only runs Stripe in test mode: use an sk_test_ key.");
  }
  client ??= new Stripe(key, { appInfo: { name: "Second Bloom" } });
  return client;
}

export function toShippingAddress(session: Stripe.Checkout.Session): ShippingAddress | null {
  const details = session.collected_information?.shipping_details;
  const address = details?.address;
  if (!details || !address?.line1 || !address.city || !address.postal_code || !address.country) {
    return null;
  }
  return {
    name: details.name,
    line1: address.line1,
    line2: address.line2,
    city: address.city,
    region: address.state,
    postalCode: address.postal_code,
    country: address.country,
  };
}

export function toCompletedCheckout(session: Stripe.Checkout.Session): CompletedCheckout {
  return {
    sessionId: session.id,
    paymentIntentId:
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : (session.payment_intent?.id ?? null),
    email: session.customer_details?.email ?? session.customer_email ?? null,
    shippingAddress: toShippingAddress(session),
  };
}

export class StripePaymentProvider implements PaymentProvider {
  readonly name = "stripe" as const;

  async createCheckout(input: CheckoutInput) {
    const session = await stripeClient().checkout.sessions.create({
      mode: "payment",
      client_reference_id: input.orderId,
      customer_email: input.email,
      metadata: { orderId: input.orderId, orderNumber: input.orderNumber },
      payment_intent_data: { metadata: { orderId: input.orderId } },
      line_items: input.items.map((item) => ({
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: item.priceCents,
          product_data: {
            name: item.title,
            metadata: { productId: item.productId },
            // Stripe can only fetch public HTTPS images.
            images: item.imageUrl?.startsWith("https://") ? [item.imageUrl] : undefined,
          },
        },
      })),
      shipping_address_collection: input.collectShipping
        ? { allowed_countries: SHIPPING_COUNTRIES }
        : undefined,
      shipping_options: [
        {
          shipping_rate_data: {
            type: "fixed_amount",
            display_name: input.shippingCents === 0 ? "Free shipping" : "Tracked shipping",
            fixed_amount: { amount: input.shippingCents, currency: "usd" },
            delivery_estimate: {
              minimum: { unit: "business_day", value: 3 },
              maximum: { unit: "business_day", value: 6 },
            },
          },
        },
      ],
      success_url: `${input.successUrl}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: input.cancelUrl,
      expires_at: Math.floor(input.expiresAt.getTime() / 1000),
    });
    if (!session.url) throw new Error("Stripe did not return a checkout URL");
    return { sessionId: session.id, url: session.url };
  }

  async retrievePaidSession(sessionId: string) {
    const session = await stripeClient().checkout.sessions.retrieve(sessionId);
    return session.payment_status === "paid" ? toCompletedCheckout(session) : null;
  }

  async refund(paymentIntentId: string) {
    await stripeClient().refunds.create({ payment_intent: paymentIntentId });
  }
}
