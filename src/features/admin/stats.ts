import "server-only";
import { connection } from "next/server";
import { db } from "@/lib/db";

const DAY = 24 * 60 * 60 * 1000;
const COLLECTED = ["DELIVERED"] as const;
const OPEN = ["PLACED", "CONFIRMED", "SHIPPED"] as const;

export type DailyRevenue = { date: string; millimes: number; orders: number };

/** Buckets delivered (paid) orders into calendar days (UTC), filling gaps with zeros. */
export function bucketByDay(
  orders: { deliveredAt: Date | null; totalMillimes: number }[],
  days: number,
  now: Date,
): DailyRevenue[] {
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const buckets = new Map<string, DailyRevenue>();
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(end - i * DAY).toISOString().slice(0, 10);
    buckets.set(date, { date, millimes: 0, orders: 0 });
  }
  for (const order of orders) {
    if (!order.deliveredAt) continue;
    const bucket = buckets.get(order.deliveredAt.toISOString().slice(0, 10));
    if (bucket) {
      bucket.millimes += order.totalMillimes;
      bucket.orders += 1;
    }
  }
  return [...buckets.values()];
}

export async function getDashboardStats() {
  await connection();
  const now = new Date();
  const since = new Date(now.getTime() - 30 * DAY);

  const [
    allTime,
    recentOrders,
    open,
    toConfirm,
    toShip,
    available,
    liveHolds,
    pendingSell,
    recent,
    soldByCategory,
  ] = await Promise.all([
    db.order.aggregate({
      where: { status: { in: [...COLLECTED] } },
      _sum: { totalMillimes: true },
      _count: true,
    }),
    db.order.findMany({
      where: { status: { in: [...COLLECTED] }, deliveredAt: { gte: since } },
      select: { deliveredAt: true, totalMillimes: true },
    }),
    db.order.aggregate({
      where: { status: { in: [...OPEN] } },
      _sum: { totalMillimes: true },
      _count: true,
    }),
    db.order.count({ where: { status: "PLACED" } }),
    db.order.count({ where: { status: "CONFIRMED" } }),
    db.product.count({ where: { status: "AVAILABLE" } }),
    db.reservation.count({ where: { expiresAt: { gt: now } } }),
    db.sellRequest.count({ where: { status: { in: ["SUBMITTED", "REVIEWING"] } } }),
    db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { _count: { select: { items: true } } },
    }),
    db.product.groupBy({ by: ["categoryId"], where: { status: "SOLD" }, _count: true }),
  ]);

  const categories = await db.category.findMany({ select: { id: true, name: true } });
  const revenue30 = recentOrders.reduce((sum, o) => sum + o.totalMillimes, 0);

  return {
    revenueAllTimeMillimes: allTime._sum.totalMillimes ?? 0,
    ordersAllTime: allTime._count,
    revenue30Millimes: revenue30,
    orders30: recentOrders.length,
    averageOrderMillimes: recentOrders.length ? Math.round(revenue30 / recentOrders.length) : 0,
    openMillimes: open._sum.totalMillimes ?? 0,
    openOrders: open._count,
    ordersToConfirm: toConfirm,
    ordersToShip: toShip,
    availableProducts: available,
    liveHolds,
    pendingSellRequests: pendingSell,
    daily: bucketByDay(recentOrders, 30, now),
    recent,
    topCategories: soldByCategory
      .map((row) => ({
        name: categories.find((c) => c.id === row.categoryId)?.name ?? "Autre",
        sold: row._count,
      }))
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 5),
  };
}
