import "server-only";
import { MockPaymentProvider } from "./mock";
import { StripePaymentProvider } from "./stripe";
import type { PaymentProvider } from "./types";

export type { PaymentProvider } from "./types";

export function paymentProviderName(): "stripe" | "mock" {
  const configured = process.env.PAYMENT_PROVIDER;
  if (configured === "stripe" || configured === "mock") return configured;
  return process.env.STRIPE_SECRET_KEY ? "stripe" : "mock";
}

/** Mock payments are for dev/CI; production must opt in explicitly. */
export function mockPaymentsAllowed(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_MOCK_PAYMENTS === "true";
}

export function getPaymentProvider(): PaymentProvider {
  if (paymentProviderName() === "stripe") return new StripePaymentProvider();
  if (!mockPaymentsAllowed()) {
    throw new Error(
      "Mock payments are disabled in production. Configure Stripe test keys or set ALLOW_MOCK_PAYMENTS=true.",
    );
  }
  return new MockPaymentProvider();
}
