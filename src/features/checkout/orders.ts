import { Prisma } from "@/generated/prisma/client";
import type { OrderStatus } from "@/generated/prisma/enums";
import type { Db } from "@/lib/db";
import { CHECKOUT_HOLD_MS, MAX_HOLD_MS } from "@/features/cart/reservation-time";
import { computeCartTotals } from "@/features/cart/totals";
import type { ShippingAddress } from "./types";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // no 0/O/1/I

export function generateOrderNumber(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `PMV-${Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("")}`;
}

export class CheckoutError extends Error {}

/**
 * When the shopper opens the checkout form we give them more time to type
 * their address. A hold can never be stretched past MAX_HOLD_MS after it was
 * created, so nobody can keep a piece locked forever.
 */
export async function extendHoldsForCheckout(db: Db, cartId: string, now = new Date()) {
  const { count } = await db.reservation.updateMany({
    where: {
      cartId,
      expiresAt: { gt: now },
      createdAt: { gt: new Date(now.getTime() - MAX_HOLD_MS + CHECKOUT_HOLD_MS) },
    },
    data: { expiresAt: new Date(now.getTime() + CHECKOUT_HOLD_MS) },
  });
  return count;
}

export type PlaceOrderInput = {
  cartId: string;
  userId?: string;
  customerName: string;
  phone: string;
  email?: string | null;
  note?: string | null;
  address: ShippingAddress;
  now?: Date;
};

/**
 * Cash on delivery: there is no payment step, so placing the order is one
 * transaction:
 *  - read the pieces this bag still holds,
 *  - flip each one AVAILABLE -> SOLD (conditional update, so a piece can
 *    never be sold twice),
 *  - create the order with price snapshots,
 *  - drop the holds, the pieces are now part of the order.
 * If anything fails the whole thing rolls back and nothing is sold.
 */
export async function placeOrder(db: Db, input: PlaceOrderInput) {
  const now = input.now ?? new Date();
  try {
    return await db.$transaction(
      async (tx) => {
        const holds = await tx.reservation.findMany({
          where: { cartId: input.cartId, expiresAt: { gt: now } },
          orderBy: { createdAt: "asc" },
          include: {
            product: { include: { images: { orderBy: { position: "asc" }, take: 1 } } },
          },
        });
        if (holds.length === 0) {
          throw new CheckoutError(
            "Votre panier est vide, ou le temps de réservation est écoulé. Ajoutez à nouveau vos pièces.",
          );
        }

        for (const hold of holds) {
          const { count } = await tx.product.updateMany({
            where: { id: hold.productId, status: "AVAILABLE" },
            data: { status: "SOLD", soldAt: now },
          });
          if (count !== 1) {
            throw new CheckoutError(`« ${hold.product.title} » n'est plus disponible.`);
          }
        }

        const totals = computeCartTotals(holds.map((h) => h.product));
        const order = await tx.order.create({
          data: {
            number: generateOrderNumber(),
            userId: input.userId,
            customerName: input.customerName,
            phone: input.phone,
            email: input.email || null,
            note: input.note || null,
            subtotalMillimes: totals.subtotalMillimes,
            shippingMillimes: totals.shippingMillimes,
            totalMillimes: totals.totalMillimes,
            shippingAddress: input.address,
            createdAt: now,
            items: {
              create: holds.map((h) => ({
                productId: h.productId,
                title: h.product.title,
                priceMillimes: h.product.priceMillimes,
                imageKey: h.product.images[0]?.key,
              })),
            },
          },
        });

        await tx.reservation.deleteMany({ where: { id: { in: holds.map((h) => h.id) } } });
        return order;
      },
      { isolationLevel: "Serializable" },
    );
  } catch (error) {
    // Two requests touched the same rows at once; Postgres asks us to retry.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      throw new CheckoutError("Un petit souci est survenu, merci de réessayer.");
    }
    throw error;
  }
}

/** What the shop can do next with an order, in the order it usually happens. */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  PLACED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "RETURNED"],
  DELIVERED: ["RETURNED"],
  CANCELLED: [],
  RETURNED: [],
};

const TIMESTAMP: Partial<
  Record<OrderStatus, "confirmedAt" | "shippedAt" | "deliveredAt" | "cancelledAt">
> = {
  CONFIRMED: "confirmedAt",
  SHIPPED: "shippedAt",
  DELIVERED: "deliveredAt",
  CANCELLED: "cancelledAt",
  RETURNED: "cancelledAt",
};

/**
 * Moves an order to its next status. Cancelled or returned orders put their
 * pieces back on sale. The status in the WHERE clause makes double clicks
 * harmless: the second update simply matches nothing.
 */
export async function updateOrderStatus(
  db: Db,
  { orderId, to, now = new Date() }: { orderId: string; to: OrderStatus; now?: Date },
): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order || !NEXT_STATUSES[order.status].includes(to)) return false;

    const field = TIMESTAMP[to];
    const { count } = await tx.order.updateMany({
      where: { id: orderId, status: order.status },
      data: { status: to, ...(field ? { [field]: now } : {}) },
    });
    if (count !== 1) return false;

    if (to === "CANCELLED" || to === "RETURNED") {
      await tx.product.updateMany({
        where: { id: { in: order.items.map((i) => i.productId) }, status: "SOLD" },
        data: { status: "AVAILABLE", soldAt: null },
      });
    }
    return true;
  });
}

/** Orders that count as money: delivered (cash collected). */
export const COLLECTED_STATUSES = ["DELIVERED"] as const satisfies OrderStatus[];
/** Orders still on their way to becoming money. */
export const OPEN_STATUSES = ["PLACED", "CONFIRMED", "SHIPPED"] as const satisfies OrderStatus[];
