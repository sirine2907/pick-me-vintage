import type { Prisma } from "@/generated/prisma/client";
import type { ShopFilters } from "./filters";

/**
 * Products a shopper may see: published (available or sold) and not part of
 * a drop that hasn't opened yet.
 */
export function visibleProductWhere(now: Date): Prisma.ProductWhereInput {
  return {
    status: { in: ["AVAILABLE", "SOLD"] },
    OR: [{ dropId: null }, { drop: { startsAt: { lte: now } } }],
  };
}

/** Translate URL filters into a Prisma `where` clause. Pure, so it is unit tested. */
export function buildProductWhere(filters: ShopFilters, now: Date): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [visibleProductWhere(now)];

  if (!filters.sold) and.push({ status: "AVAILABLE" });
  if (filters.category.length) and.push({ category: { slug: { in: filters.category } } });
  if (filters.size.length) and.push({ size: { in: filters.size } });
  if (filters.brand.length) {
    and.push({
      OR: filters.brand.map((brand) => ({ brand: { equals: brand, mode: "insensitive" } })),
    });
  }
  if (filters.era.length) and.push({ era: { in: filters.era } });
  if (filters.condition.length) and.push({ condition: { in: filters.condition } });
  if (filters.color.length) and.push({ color: { in: filters.color } });
  if (filters.edit) and.push({ edits: { some: { slug: filters.edit } } });
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    and.push({
      priceMillimes: {
        ...(filters.minPrice !== undefined && { gte: filters.minPrice * 1000 }),
        ...(filters.maxPrice !== undefined && { lte: filters.maxPrice * 1000 }),
      },
    });
  }
  if (filters.q) {
    const contains = { contains: filters.q, mode: "insensitive" as const };
    and.push({
      OR: [
        { title: contains },
        { brand: contains },
        { description: contains },
        { fabric: contains },
      ],
    });
  }

  return { AND: and };
}

export function buildProductOrderBy(
  sort: ShopFilters["sort"],
): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price-asc":
      return [{ priceMillimes: "asc" }, { id: "asc" }];
    case "price-desc":
      return [{ priceMillimes: "desc" }, { id: "asc" }];
    default:
      // Sold pieces sink to the end so the grid leads with what you can buy.
      return [{ status: "asc" }, { publishedAt: "desc" }, { id: "asc" }];
  }
}
