import "server-only";
import { formatPhone } from "@/features/account/schemas";
import { OrderConfirmationEmail } from "@/emails/order-confirmation-email";
import { db } from "@/lib/db";
import { emailEnabled } from "@/lib/email/enabled";
import { sendEmail } from "@/lib/email/send";
import { absoluteUrl } from "@/lib/site";
import type { ShippingAddress } from "./types";

/**
 * Emails sent when an order is placed: a thank-you to the customer (if they
 * gave an email) and an alert to the shop (SHOP_NOTIFY_EMAIL). Sent once,
 * guarded by `emailSentAt`. Does nothing until email is set up.
 */
export async function sendOrderEmails(orderId: string) {
  if (!emailEnabled()) return;
  // Claim the send atomically so a retry never emails twice.
  const { count } = await db.order.updateMany({
    where: { id: orderId, emailSentAt: null },
    data: { emailSentAt: new Date() },
  });
  if (count === 0) return;

  const order = await db.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { items: true },
  });
  const props = {
    number: order.number,
    customerName: order.customerName,
    phone: formatPhone(order.phone),
    items: order.items,
    subtotalMillimes: order.subtotalMillimes,
    shippingMillimes: order.shippingMillimes,
    totalMillimes: order.totalMillimes,
    address: order.shippingAddress as ShippingAddress,
    note: order.note,
  };

  const shopEmail = process.env.SHOP_NOTIFY_EMAIL;
  const sends: Promise<void>[] = [];
  if (order.email) {
    sends.push(
      sendEmail({
        to: order.email,
        subject: `Commande ${order.number} reçue`,
        react: OrderConfirmationEmail({
          ...props,
          audience: "customer",
          orderUrl: absoluteUrl("/track"),
        }),
      }),
    );
  }
  if (shopEmail) {
    sends.push(
      sendEmail({
        to: shopEmail,
        subject: `Nouvelle commande ${order.number} · ${order.customerName}`,
        react: OrderConfirmationEmail({
          ...props,
          audience: "shop",
          orderUrl: absoluteUrl("/admin/orders"),
        }),
      }),
    );
  }
  const results = await Promise.allSettled(sends);
  for (const result of results) {
    if (result.status === "rejected") console.error("Order email failed", result.reason);
  }
}
