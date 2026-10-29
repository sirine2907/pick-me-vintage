export type ShippingAddress = {
  name: string;
  line1: string;
  line2?: string | null;
  city: string;
  region?: string | null;
  postalCode: string;
  country: string;
};

export type CheckoutInput = {
  orderId: string;
  orderNumber: string;
  email?: string;
  items: { productId: string; title: string; priceCents: number; imageUrl?: string }[];
  shippingCents: number;
  /** False when the shopper picked a saved address on our side. */
  collectShipping: boolean;
  successUrl: string;
  cancelUrl: string;
  expiresAt: Date;
};

export type CompletedCheckout = {
  sessionId: string;
  paymentIntentId: string | null;
  email: string | null;
  shippingAddress: ShippingAddress | null;
};

export interface PaymentProvider {
  readonly name: "stripe" | "mock";
  createCheckout(input: CheckoutInput): Promise<{ sessionId: string; url: string }>;
  /** Returns the completed session, or null if it is not (yet) paid. */
  retrievePaidSession(sessionId: string): Promise<CompletedCheckout | null>;
  refund(paymentIntentId: string): Promise<void>;
}
