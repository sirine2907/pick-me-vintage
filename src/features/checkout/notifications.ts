import "server-only";
import { OrderConfirmationEmail } from "@/emails/order-confirmation-email";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { absoluteUrl } from "@/lib/site";
import type { ShippingAddress } from "./payments/types";

/** Sends the order confirmation once (guarded by `emailSentAt`). */
export async function sendOrderConfirmation(orderId: string) {
  // Claim the send atomically so concurrent fulfilment paths email only once.
  const { count } = await db.order.updateMany({
    where: { id: orderId, emailSentAt: null, status: "PAID" },
    data: { emailSentAt: new Date() },
  });
  if (count === 0) return;

  const order = await db.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order.email) return;
  try {
    await sendEmail({
      to: order.email,
      subject: `Order ${order.number} is confirmed`,
      react: OrderConfirmationEmail({
        number: order.number,
        items: order.items,
        subtotalCents: order.subtotalCents,
        shippingCents: order.shippingCents,
        totalCents: order.totalCents,
        address: order.shippingAddress as ShippingAddress | null,
        orderUrl: absoluteUrl(order.userId ? `/account/orders/${order.id}` : "/account"),
      }),
    });
  } catch (error) {
    // Release the claim so a retry (e.g. Stripe re-delivering the webhook) can send it.
    await db.order.update({ where: { id: orderId }, data: { emailSentAt: null } });
    throw error;
  }
}
