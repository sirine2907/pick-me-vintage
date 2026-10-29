import "server-only";
import { db } from "@/lib/db";
import { sendOrderConfirmation } from "./notifications";
import { type FulfillResult, fulfillOrder } from "./orders";
import { getPaymentProvider } from "./payments";
import type { CompletedCheckout } from "./payments/types";

/** Shared by the webhook, the success page and the mock checkout. */
export async function completeCheckout(completed: CompletedCheckout): Promise<FulfillResult> {
  const result = await fulfillOrder(db, completed);
  if (result.status === "fulfilled") {
    await sendOrderConfirmation(result.orderId).catch((error) =>
      console.error("Order confirmation email failed", error),
    );
  }
  if (result.status === "conflict" && result.paymentIntentId) {
    // Never keep money for a piece we can't send.
    await getPaymentProvider().refund(result.paymentIntentId);
    console.warn(`Order ${result.orderId} conflicted with another sale and was refunded`);
  }
  return result;
}
