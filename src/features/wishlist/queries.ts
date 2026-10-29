import "server-only";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { toCard } from "@/features/catalog/queries";

/** A shopper's hearted pieces (sold ones included, so they know what they missed). */
export async function getWishlist(userId: string) {
  await connection();
  const now = new Date();
  const items = await db.wishlistItem.findMany({
    where: { userId, product: { status: { in: ["AVAILABLE", "SOLD"] } } },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        include: {
          category: { select: { slug: true, name: true } },
          images: { orderBy: { position: "asc" }, take: 2 },
          reservation: { select: { expiresAt: true, cartId: true } },
        },
      },
    },
  });
  return items.map((item) => toCard(item.product, now));
}
