import "server-only";
import { connection } from "next/server";
import { db } from "@/lib/db";

const DAY = 24 * 60 * 60 * 1000;
const PAID = ["PAID", "SHIPPED"] as const;

export type DailyRevenue = { date: string; cents: number; orders: number };

/** Buckets paid orders into calendar days (UTC), filling gaps with zeros. */
export function bucketByDay(
  orders: { paidAt: Date | null; totalCents: number }[],
  days: number,
  now: Date,
): DailyRevenue[] {
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const buckets = new Map<string, DailyRevenue>();
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(end - i * DAY).toISOString().slice(0, 10);
    buckets.set(date, { date, cents: 0, orders: 0 });
  }
  for (const order of orders) {
    if (!order.paidAt) continue;
    const bucket = buckets.get(order.paidAt.toISOString().slice(0, 10));
    if (bucket) {
      bucket.cents += order.totalCents;
      bucket.orders += 1;
    }
  }
  return [...buckets.values()];
}

export async function getDashboardStats() {
  await connection();
  const now = new Date();
  const since = new Date(now.getTime() - 30 * DAY);

  const [allTime, recentOrders, available, liveHolds, pendingSell, recent, soldByCategory] =
    await Promise.all([
      db.order.aggregate({
        where: { status: { in: [...PAID] } },
        _sum: { totalCents: true },
        _count: true,
      }),
      db.order.findMany({
        where: { status: { in: [...PAID] }, paidAt: { gte: since } },
        select: { paidAt: true, totalCents: true },
      }),
      db.product.count({ where: { status: "AVAILABLE" } }),
      db.reservation.count({ where: { expiresAt: { gt: now } } }),
      db.sellRequest.count({ where: { status: { in: ["SUBMITTED", "REVIEWING"] } } }),
      db.order.findMany({
        where: { status: { not: "PENDING" } },
        orderBy: { createdAt: "desc" },
        take: 6,
        include: { _count: { select: { items: true } } },
      }),
      db.product.groupBy({ by: ["categoryId"], where: { status: "SOLD" }, _count: true }),
    ]);

  const categories = await db.category.findMany({ select: { id: true, name: true } });
  const revenue30 = recentOrders.reduce((sum, o) => sum + o.totalCents, 0);

  return {
    revenueAllTimeCents: allTime._sum.totalCents ?? 0,
    ordersAllTime: allTime._count,
    revenue30Cents: revenue30,
    orders30: recentOrders.length,
    averageOrderCents: recentOrders.length ? Math.round(revenue30 / recentOrders.length) : 0,
    availableProducts: available,
    liveHolds,
    pendingSellRequests: pendingSell,
    daily: bucketByDay(recentOrders, 30, now),
    recent,
    topCategories: soldByCategory
      .map((row) => ({
        name: categories.find((c) => c.id === row.categoryId)?.name ?? "Other",
        sold: row._count,
      }))
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 5),
  };
}
