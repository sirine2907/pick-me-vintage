import { describe, expect, it } from "vitest";
import {
  countActiveFilters,
  parseShopFilters,
  serializeShopFilters,
  toggleFilterValue,
} from "@/features/catalog/filters";

describe("parseShopFilters", () => {
  it("returns safe defaults for an empty query", () => {
    const filters = parseShopFilters({});
    expect(filters).toMatchObject({
      category: [],
      size: [],
      era: [],
      sort: "newest",
      page: 1,
      sold: false,
    });
    expect(filters.minPrice).toBeUndefined();
  });

  it("accepts repeated and comma-separated multi-values, de-duplicated", () => {
    const filters = parseShopFilters({ size: ["S", "M,S"], era: "SEVENTIES,NINETIES" });
    expect(filters.size).toEqual(["S", "M"]);
    expect(filters.era).toEqual(["SEVENTIES", "NINETIES"]);
  });

  it("drops unknown enum values instead of failing", () => {
    const filters = parseShopFilters({ size: ["S", "XXXL"], era: "1920s", color: "chartreuse" });
    expect(filters.size).toEqual(["S"]);
    expect(filters.era).toEqual([]);
    expect(filters.color).toEqual([]);
  });

  it("rejects malformed slugs and unknown sorts", () => {
    const filters = parseShopFilters({ category: ["dresses", "<script>"], sort: "drop table" });
    expect(filters.category).toEqual(["dresses"]);
    expect(filters.sort).toBe("newest");
  });

  it("parses prices and swaps a reversed range", () => {
    expect(parseShopFilters({ minPrice: "120", maxPrice: "40" })).toMatchObject({
      minPrice: 40,
      maxPrice: 120,
    });
    expect(parseShopFilters({ minPrice: "-5", maxPrice: "abc" }).minPrice).toBeUndefined();
  });

  it("clamps the page to a sane positive integer", () => {
    expect(parseShopFilters({ page: "3" }).page).toBe(3);
    expect(parseShopFilters({ page: "0" }).page).toBe(1);
    expect(parseShopFilters({ page: "2.5" }).page).toBe(1);
    expect(parseShopFilters({ page: "99999" }).page).toBe(1);
  });

  it("trims and caps the search query", () => {
    expect(parseShopFilters({ q: "  cardigan  " }).q).toBe("cardigan");
    expect(parseShopFilters({ q: "x".repeat(200) }).q).toHaveLength(80);
    expect(parseShopFilters({ q: "   " }).q).toBeUndefined();
  });
});

describe("serializeShopFilters", () => {
  it("produces a stable, minimal query string", () => {
    const filters = parseShopFilters({ size: ["M", "S"], sort: "newest", page: "1" });
    expect(serializeShopFilters(filters)).toBe("size=M&size=S");
  });

  it("round-trips through the parser", () => {
    const query =
      "category=dresses&era=SEVENTIES&size=S&minPrice=20&maxPrice=90&sort=price-asc&sold=1&page=2";
    const parsed = parseShopFilters(Object.fromEntries(new URLSearchParams(query)));
    const again = parseShopFilters(
      Object.fromEntries(new URLSearchParams(serializeShopFilters(parsed))),
    );
    expect(again).toEqual(parsed);
  });
});

describe("toggleFilterValue / countActiveFilters", () => {
  it("adds and removes values and resets pagination", () => {
    const base = parseShopFilters({ page: "4" });
    const added = toggleFilterValue(base, "era", "SEVENTIES");
    expect(added.era).toEqual(["SEVENTIES"]);
    expect(added.page).toBe(1);
    expect(toggleFilterValue(added, "era", "SEVENTIES").era).toEqual([]);
  });

  it("counts user-facing filters only", () => {
    const filters = parseShopFilters({
      size: ["S", "M"],
      minPrice: "10",
      maxPrice: "50",
      sort: "price-asc",
      page: "2",
      q: "silk",
    });
    // two sizes + one price range + one search; sort and page don't count
    expect(countActiveFilters(filters)).toBe(4);
  });
});
