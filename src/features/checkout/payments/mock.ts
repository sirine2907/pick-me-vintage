import type { CheckoutInput, PaymentProvider } from "./types";

/**
 * A stand-in for Stripe Checkout used in local development, CI and e2e tests
 * (no network, no keys). It sends shoppers to /checkout/mock/[sessionId],
 * whose "Pay" button runs the exact same fulfilment code as the Stripe
 * webhook.
 */
export class MockPaymentProvider implements PaymentProvider {
  readonly name = "mock" as const;

  async createCheckout(_input: CheckoutInput) {
    const sessionId = `mock_cs_${crypto.randomUUID().replaceAll("-", "")}`;
    return { sessionId, url: `/checkout/mock/${sessionId}` };
  }

  async retrievePaidSession() {
    // Mock sessions are completed synchronously by the mock checkout page.
    return null;
  }

  async refund(paymentIntentId: string) {
    console.info(`[mock payments] refunded ${paymentIntentId}`);
  }
}
