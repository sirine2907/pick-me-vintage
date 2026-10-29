import { Prisma } from "@/generated/prisma/client";
import type { Db } from "@/lib/db";
import { RESERVATION_MS, reservationExpiry } from "./reservation-time";

/**
 * One-of-a-kind inventory: every product has exactly one unit. A reservation
 * row is the lock. `Reservation.productId` is UNIQUE, so even if two shoppers
 * press "add to bag" in the same millisecond only one INSERT can succeed; the
 * other gets a unique-constraint violation, which we turn into a friendly
 * "someone else has it" result.
 *
 * Takes the Prisma client as an argument so the logic can be exercised
 * directly against a test database.
 */

export type ReserveResult =
  | { ok: true; expiresAt: Date; alreadyHeld: boolean }
  | { ok: false; reason: "not_found" | "sold" | "unavailable" | "held_by_someone_else" };

export async function reserveProduct(
  db: Db,
  {
    productId,
    cartId,
    now = new Date(),
    durationMs = RESERVATION_MS,
  }: {
    productId: string;
    cartId: string;
    now?: Date;
    durationMs?: number;
  },
): Promise<ReserveResult> {
  try {
    return await db.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: productId },
        select: { status: true, drop: { select: { startsAt: true } } },
      });
      if (!product) return { ok: false, reason: "not_found" } as const;
      if (product.status === "SOLD") return { ok: false, reason: "sold" } as const;
      if (product.status !== "AVAILABLE" || (product.drop && product.drop.startsAt > now)) {
        return { ok: false, reason: "unavailable" } as const;
      }

      const existing = await tx.reservation.findUnique({ where: { productId } });
      if (existing && existing.expiresAt > now) {
        if (existing.cartId === cartId) {
          // Re-adding an item you already hold does not extend the timer.
          return { ok: true, expiresAt: existing.expiresAt, alreadyHeld: true } as const;
        }
        return { ok: false, reason: "held_by_someone_else" } as const;
      }

      // Clear an expired hold (if any) before claiming the piece. The delete
      // is conditional on expiry so we can never remove a live reservation.
      if (existing) {
        await tx.reservation.deleteMany({ where: { productId, expiresAt: { lte: now } } });
      }

      const expiresAt = reservationExpiry(now, durationMs);
      await tx.reservation.create({ data: { productId, cartId, expiresAt } });
      return { ok: true, expiresAt, alreadyHeld: false } as const;
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, reason: "held_by_someone_else" };
    }
    throw error;
  }
}

export async function releaseReservation(
  db: Db,
  { productId, cartId }: { productId: string; cartId: string },
): Promise<boolean> {
  // Pieces already handed to checkout stay locked until the session ends.
  const { count } = await db.reservation.deleteMany({
    where: { productId, cartId, orderId: null },
  });
  return count > 0;
}

/** Active (unexpired) reservations for a cart, oldest first. */
export async function getActiveReservations(db: Db, cartId: string, now = new Date()) {
  return db.reservation.findMany({
    where: { cartId, expiresAt: { gt: now } },
    orderBy: { createdAt: "asc" },
    include: {
      product: {
        include: {
          category: true,
          images: { orderBy: { position: "asc" }, take: 1 },
        },
      },
    },
  });
}

/** Deletes expired holds. Safe to run at any time; used by the cron route. */
export async function purgeExpiredReservations(db: Db, now = new Date()): Promise<number> {
  const { count } = await db.reservation.deleteMany({ where: { expiresAt: { lte: now } } });
  return count;
}
