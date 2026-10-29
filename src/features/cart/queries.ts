import "server-only";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/storage";
import { readCartId } from "./cart-cookie";
import { getActiveReservations } from "./reservations";
import { computeCartTotals } from "./totals";

/** The current shopper's bag: active holds plus totals. */
export async function getCart() {
  await connection();
  const cartId = await readCartId();
  const reservations = cartId ? await getActiveReservations(db, cartId) : [];
  const items = reservations.map((r) => ({
    productId: r.productId,
    slug: r.product.slug,
    title: r.product.title,
    brand: r.product.brand,
    size: r.product.size,
    categoryName: r.product.category.name,
    priceCents: r.product.priceCents,
    expiresAt: r.expiresAt.toISOString(),
    inCheckout: r.orderId !== null,
    image: r.product.images[0]
      ? {
          url: mediaUrl(r.product.images[0].key),
          alt: r.product.images[0].alt,
          blurDataUrl: r.product.images[0].blurDataUrl,
        }
      : null,
  }));
  return { cartId, items, totals: computeCartTotals(items) };
}

export type CartView = Awaited<ReturnType<typeof getCart>>;
