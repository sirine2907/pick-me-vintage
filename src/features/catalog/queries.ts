import "server-only";
// Inventory is live (reservations expire, pieces sell), so every query here
// calls `connection()` to opt out of prerendering and read at request time.
import { connection } from "next/server";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/storage";
import type { ShopFilters } from "./filters";
import { measurementsSchema } from "./schemas";
import { buildProductOrderBy, buildProductWhere, visibleProductWhere } from "./where";
import { PAGE_SIZE } from "./constants";

const cardInclude = {
  category: { select: { slug: true, name: true } },
  images: { orderBy: { position: "asc" }, take: 2 },
  reservation: { select: { expiresAt: true, cartId: true } },
} satisfies Prisma.ProductInclude;

type CardRow = Awaited<ReturnType<typeof fetchCards>>[number];

function fetchCards(args: Omit<Prisma.ProductFindManyArgs, "include" | "select">) {
  return db.product.findMany({ ...args, include: cardInclude });
}

export type ProductCardData = {
  id: string;
  slug: string;
  title: string;
  brand: string;
  size: string;
  era: CardRow["era"];
  priceMillimes: number;
  status: CardRow["status"];
  categoryName: string;
  reserved: boolean;
  images: { url: string; alt: string; width: number; height: number; blurDataUrl: string | null }[];
};

export function toCard(row: CardRow, now = new Date()): ProductCardData {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    brand: row.brand,
    size: row.size,
    era: row.era,
    priceMillimes: row.priceMillimes,
    status: row.status,
    categoryName: row.category.name,
    reserved: Boolean(row.reservation && row.reservation.expiresAt > now),
    images: row.images.map((image) => ({
      url: mediaUrl(image.key),
      alt: image.alt,
      width: image.width,
      height: image.height,
      blurDataUrl: image.blurDataUrl,
    })),
  };
}

export async function searchProducts(filters: ShopFilters) {
  await connection();
  const now = new Date();
  const where = buildProductWhere(filters, now);
  const [rows, total] = await Promise.all([
    fetchCards({
      where,
      orderBy: buildProductOrderBy(filters.sort),
      skip: (filters.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.product.count({ where }),
  ]);
  return {
    products: rows.map((row) => toCard(row, now)),
    total,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getNewArrivals(limit = 8) {
  await connection();
  const now = new Date();
  const rows = await fetchCards({
    where: { AND: [visibleProductWhere(now), { status: "AVAILABLE" }] },
    orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
    take: limit,
  });
  return rows.map((row) => toCard(row, now));
}

/** Options for the filter panel, derived from what is actually in stock. */
export const getFilterOptions = cache(async () => {
  await connection();
  const now = new Date();
  const where = visibleProductWhere(now);
  const [categories, brands, price] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
    db.product.groupBy({ by: ["brand"], where, orderBy: { brand: "asc" } }),
    db.product.aggregate({ where, _max: { priceMillimes: true } }),
  ]);
  return {
    categories,
    brands: brands.map((b) => b.brand),
    maxPrice: Math.ceil((price._max.priceMillimes ?? 300000) / 1000 / 10) * 10,
  };
});

export const getEdits = cache(async () => {
  await connection();
  const now = new Date();
  return db.edit.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      _count: {
        select: {
          products: { where: { AND: [visibleProductWhere(now), { status: "AVAILABLE" }] } },
        },
      },
      products: {
        where: { AND: [visibleProductWhere(now), { status: "AVAILABLE" }] },
        orderBy: { publishedAt: "desc" },
        take: 1,
        include: { images: { orderBy: { position: "asc" }, take: 1 } },
      },
    },
  });
});

export const getProductBySlug = cache(async (slug: string) => {
  await connection();
  const now = new Date();
  const product = await db.product.findFirst({
    where: { AND: [{ slug }, visibleProductWhere(now)] },
    include: {
      category: true,
      drop: { select: { slug: true, title: true } },
      edits: { select: { slug: true, title: true } },
      images: { orderBy: { position: "asc" } },
      reservation: { select: { expiresAt: true, cartId: true } },
    },
  });
  if (!product) return null;
  const measurements = measurementsSchema.safeParse(product.measurements);
  return {
    ...product,
    measurements: measurements.success ? measurements.data : [],
    images: product.images.map((image) => ({ ...image, url: mediaUrl(image.key) })),
  };
});

export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>;

/** Pieces from the same category, preferring the same size or era. */
export async function getSimilarProducts(product: ProductDetail, limit = 4) {
  await connection();
  const now = new Date();
  const rows = await fetchCards({
    where: {
      AND: [
        visibleProductWhere(now),
        { status: "AVAILABLE", id: { not: product.id } },
        {
          OR: [
            { categoryId: product.categoryId, OR: [{ size: product.size }, { era: product.era }] },
            { edits: { some: { slug: { in: product.edits.map((e) => e.slug) } } } },
          ],
        },
      ],
    },
    orderBy: { publishedAt: "desc" },
    take: limit,
  });
  return rows.map((row) => toCard(row, now));
}

export async function getWishlistIds(userId: string | undefined): Promise<Set<string>> {
  if (!userId) return new Set();
  const rows = await db.wishlistItem.findMany({ where: { userId }, select: { productId: true } });
  return new Set(rows.map((r) => r.productId));
}
