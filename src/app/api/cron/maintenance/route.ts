import { timingSafeEqual } from "node:crypto";
import { sendDueDropReminders } from "@/features/drops/reminders";
import { purgeExpiredReservations } from "@/features/cart/reservations";
import { db } from "@/lib/db";

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(header);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/**
 * Periodic housekeeping (Vercel Cron, every 5 minutes; see vercel.json).
 * Reservations already expire on their own because every query compares
 * `expiresAt` to now; this just keeps the tables tidy and sends reminders.
 */
export async function GET(request: Request) {
  if (!authorized(request)) return new Response("Unauthorized", { status: 401 });
  const now = new Date();

  const [reservations, staleOrders, rateLimits] = await Promise.all([
    purgeExpiredReservations(db, now),
    db.order.updateMany({
      where: { status: "PENDING", createdAt: { lt: new Date(now.getTime() - 2 * 60 * 60 * 1000) } },
      data: { status: "EXPIRED" },
    }),
    db.rateLimit.deleteMany({ where: { expiresAt: { lt: now } } }),
  ]);
  const reminders = await sendDueDropReminders(now);

  return Response.json({
    releasedReservations: reservations,
    expiredOrders: staleOrders.count,
    clearedRateLimits: rateLimits.count,
    remindersSent: reminders,
  });
}
