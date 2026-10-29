import "server-only";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/storage";

export async function getAccountOverview(userId: string) {
  const [orders, wishlistCount, sellRequestCount] = await Promise.all([
    db.order.findMany({
      where: { userId, status: { in: ["PAID", "SHIPPED", "REFUNDED"] } },
      orderBy: { createdAt: "desc" },
      include: { items: true },
      take: 20,
    }),
    db.wishlistItem.count({ where: { userId } }),
    db.sellRequest.count({ where: { userId } }),
  ]);
  return {
    orders: orders.map((order) => ({
      ...order,
      items: order.items.map((item) => ({
        ...item,
        imageUrl: item.imageKey ? mediaUrl(item.imageKey) : null,
      })),
    })),
    wishlistCount,
    sellRequestCount,
  };
}

export async function getOrderForUser(userId: string, orderId: string) {
  const order = await db.order.findFirst({
    where: { id: orderId, userId },
    include: { items: true },
  });
  if (!order) return null;
  return {
    ...order,
    items: order.items.map((item) => ({
      ...item,
      imageUrl: item.imageKey ? mediaUrl(item.imageKey) : null,
    })),
  };
}

export const ORDER_STATUS_LABELS = {
  PENDING: "Awaiting payment",
  PAID: "Paid · being wrapped",
  SHIPPED: "On its way",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
  REFUNDED: "Refunded",
} as const;
