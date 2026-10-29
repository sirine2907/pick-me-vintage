import { Prisma } from "@/generated/prisma/client";
import type { Db } from "@/lib/db";
import { CHECKOUT_HOLD_MS } from "@/features/cart/reservation-time";
import { computeCartTotals } from "@/features/cart/totals";
import type { CompletedCheckout, ShippingAddress } from "./payments/types";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // no 0/O/1/I

export function generateOrderNumber(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `SB-${Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("")}`;
}

export class CheckoutError extends Error {}

/**
 * Step 1 of checkout, in one transaction:
 *  - cancel any earlier unfinished checkout for this bag,
 *  - create a PENDING order with price snapshots,
 *  - extend every hold so it outlives the payment session.
 * The conditional `updateMany` only touches holds that are still live, so if
 * any piece's 15 minutes ran out the whole checkout is rejected.
 */
export async function beginCheckout(
  db: Db,
  {
    cartId,
    userId,
    email,
    shippingAddress,
    paymentProvider,
    now = new Date(),
  }: {
    cartId: string;
    userId?: string;
    email?: string;
    shippingAddress?: ShippingAddress;
    paymentProvider: string;
    now?: Date;
  },
) {
  return db.$transaction(
    async (tx) => {
      const holds = await tx.reservation.findMany({
        where: { cartId, expiresAt: { gt: now } },
        include: { product: { include: { images: { orderBy: { position: "asc" }, take: 1 } } } },
      });
      if (holds.length === 0) throw new CheckoutError("Your bag is empty, or your holds expired.");

      const previousOrderIds = [
        ...new Set(holds.map((h) => h.orderId).filter(Boolean)),
      ] as string[];
      if (previousOrderIds.length) {
        await tx.order.updateMany({
          where: { id: { in: previousOrderIds }, status: "PENDING" },
          data: { status: "CANCELLED" },
        });
      }

      const totals = computeCartTotals(holds.map((h) => h.product));
      const order = await tx.order.create({
        data: {
          number: generateOrderNumber(),
          userId,
          email,
          paymentProvider,
          subtotalCents: totals.subtotalCents,
          shippingCents: totals.shippingCents,
          totalCents: totals.totalCents,
          shippingAddress: shippingAddress ?? Prisma.JsonNull,
          items: {
            create: holds.map((h) => ({
              productId: h.productId,
              title: h.product.title,
              priceCents: h.product.priceCents,
              imageKey: h.product.images[0]?.key,
            })),
          },
        },
      });

      const holdUntil = new Date(now.getTime() + CHECKOUT_HOLD_MS);
      const { count } = await tx.reservation.updateMany({
        where: { id: { in: holds.map((h) => h.id) }, cartId, expiresAt: { gt: now } },
        data: { orderId: order.id, expiresAt: holdUntil },
      });
      if (count !== holds.length) {
        throw new CheckoutError("One of your holds just expired. Please review your bag.");
      }

      return {
        order,
        totals,
        items: holds.map((h) => ({
          productId: h.productId,
          title: h.product.title,
          priceCents: h.product.priceCents,
          imageKey: h.product.images[0]?.key,
        })),
      };
    },
    { isolationLevel: "Serializable" },
  );
}

export async function attachCheckoutSession(db: Db, orderId: string, sessionId: string) {
  await db.order.update({ where: { id: orderId }, data: { checkoutSessionId: sessionId } });
}

/** Undo step 1 when the payment provider could not create a session. */
export async function abandonCheckout(db: Db, orderId: string) {
  await db.$transaction([
    db.order.update({ where: { id: orderId }, data: { status: "CANCELLED" } }),
    db.reservation.updateMany({
      where: { orderId },
      // Give the shopper a few minutes to retry before the pieces go back.
      data: { orderId: null, expiresAt: new Date(Date.now() + 5 * 60 * 1000) },
    }),
  ]);
}

export type FulfillResult =
  | { status: "fulfilled"; orderId: string }
  | { status: "already_fulfilled"; orderId: string }
  | { status: "conflict"; orderId: string; paymentIntentId: string | null }
  | { status: "not_found" };

/**
 * Step 2, called by the Stripe webhook, the success page and the mock
 * checkout. Idempotent: a second call for the same session is a no-op.
 * Each product flips AVAILABLE -> SOLD with a conditional update; if any piece
 * was somehow sold elsewhere, the whole transaction rolls back and the caller
 * refunds the payment.
 */
export async function fulfillOrder(
  db: Db,
  completed: CompletedCheckout,
  now = new Date(),
): Promise<FulfillResult> {
  const order = await db.order.findUnique({
    where: { checkoutSessionId: completed.sessionId },
    include: { items: true },
  });
  if (!order) return { status: "not_found" };
  if (order.status === "PAID" || order.status === "SHIPPED") {
    return { status: "already_fulfilled", orderId: order.id };
  }

  try {
    await db.$transaction(async (tx) => {
      for (const item of order.items) {
        // A late payment must not take a piece another shopper now holds.
        const heldElsewhere = await tx.reservation.findFirst({
          where: {
            productId: item.productId,
            expiresAt: { gt: now },
            OR: [{ orderId: null }, { orderId: { not: order.id } }],
          },
        });
        if (heldElsewhere)
          throw new CheckoutError(`Product ${item.productId} is held by another cart`);
        const { count } = await tx.product.updateMany({
          where: { id: item.productId, status: "AVAILABLE" },
          data: { status: "SOLD", soldAt: now },
        });
        if (count !== 1)
          throw new CheckoutError(`Product ${item.productId} is no longer available`);
      }
      await tx.reservation.deleteMany({ where: { orderId: order.id } });
      // Status guard makes concurrent webhook + success-page calls safe.
      const { count } = await tx.order.updateMany({
        where: { id: order.id, status: { in: ["PENDING", "EXPIRED", "CANCELLED"] } },
        data: {
          status: "PAID",
          paidAt: now,
          paymentIntentId: completed.paymentIntentId,
          email: order.email ?? completed.email,
          ...(order.shippingAddress === null && completed.shippingAddress
            ? { shippingAddress: completed.shippingAddress }
            : {}),
        },
      });
      if (count !== 1) throw new AlreadyFulfilled();
    });
  } catch (error) {
    if (error instanceof AlreadyFulfilled)
      return { status: "already_fulfilled", orderId: order.id };
    if (error instanceof CheckoutError) {
      await db.$transaction([
        db.order.update({
          where: { id: order.id },
          data: { status: "REFUNDED", paymentIntentId: completed.paymentIntentId },
        }),
        db.reservation.deleteMany({ where: { orderId: order.id } }),
      ]);
      return { status: "conflict", orderId: order.id, paymentIntentId: completed.paymentIntentId };
    }
    throw error;
  }
  return { status: "fulfilled", orderId: order.id };
}

class AlreadyFulfilled extends Error {}

/** The payment session timed out: release the pieces back to the rail. */
export async function expireCheckout(db: Db, sessionId: string) {
  const order = await db.order.findUnique({ where: { checkoutSessionId: sessionId } });
  if (!order || order.status !== "PENDING") return false;
  await db.$transaction([
    db.order.update({ where: { id: order.id }, data: { status: "EXPIRED" } }),
    db.reservation.deleteMany({ where: { orderId: order.id } }),
  ]);
  return true;
}
