import { describe, expect, it } from "vitest";
import { parseShopFilters } from "@/features/catalog/filters";
import { buildProductOrderBy, buildProductWhere } from "@/features/catalog/where";

const now = new Date("2026-10-29T12:00:00Z");

describe("buildProductWhere", () => {
  it("only shows published pieces outside unopened drops, available by default", () => {
    const where = buildProductWhere(parseShopFilters({}), now);
    expect(where.AND).toEqual([
      {
        status: { in: ["AVAILABLE", "SOLD"] },
        OR: [{ dropId: null }, { drop: { startsAt: { lte: now } } }],
      },
      { status: "AVAILABLE" },
    ]);
  });

  it("includes sold pieces when asked", () => {
    const where = buildProductWhere(parseShopFilters({ sold: "1" }), now);
    expect(where.AND).not.toContainEqual({ status: "AVAILABLE" });
  });

  it("translates every filter", () => {
    const where = buildProductWhere(
      parseShopFilters({
        category: "dresses",
        size: "S",
        brand: "Levi's",
        era: "SEVENTIES",
        condition: "MINT",
        color: "denim",
        edit: "70s-denim",
        minPrice: "20",
        maxPrice: "80",
        q: "flare",
      }),
      now,
    );
    const clauses = where.AND as object[];
    expect(clauses).toContainEqual({ category: { slug: { in: ["dresses"] } } });
    expect(clauses).toContainEqual({ size: { in: ["S"] } });
    expect(clauses).toContainEqual({ OR: [{ brand: { equals: "Levi's", mode: "insensitive" } }] });
    expect(clauses).toContainEqual({ era: { in: ["SEVENTIES"] } });
    expect(clauses).toContainEqual({ condition: { in: ["MINT"] } });
    expect(clauses).toContainEqual({ color: { in: ["denim"] } });
    expect(clauses).toContainEqual({ edits: { some: { slug: "70s-denim" } } });
    // Prices in the URL are dinars; the database stores millimes.
    expect(clauses).toContainEqual({ priceMillimes: { gte: 20000, lte: 80000 } });
    expect(JSON.stringify(clauses)).toContain('"contains":"flare"');
  });

  it("supports an open-ended price range", () => {
    const clauses = buildProductWhere(parseShopFilters({ minPrice: "50" }), now).AND as object[];
    expect(clauses).toContainEqual({ priceMillimes: { gte: 50000 } });
  });
});

describe("buildProductOrderBy", () => {
  it("sorts by price with a stable tie-breaker", () => {
    expect(buildProductOrderBy("price-asc")).toEqual([{ priceMillimes: "asc" }, { id: "asc" }]);
    expect(buildProductOrderBy("price-desc")[0]).toEqual({ priceMillimes: "desc" });
  });

  it("puts available pieces before sold ones when sorting by newest", () => {
    expect(buildProductOrderBy("newest")[0]).toEqual({ status: "asc" });
  });
});
