import { describe, expect, it } from "vitest";
import { bucketByDay } from "@/features/admin/stats";
import { slugify } from "@/features/admin/products/schema";
import { safeCallbackUrl } from "@/features/auth/callback-url";
import { generateOrderNumber } from "@/features/checkout/orders";
import { addressSchema } from "@/features/account/schemas";
import { cmToInches } from "@/features/catalog/schemas";
import { formatPrice } from "@/lib/money";
import { assertSafeKey } from "@/lib/storage/types";

describe("formatPrice", () => {
  it("drops cents for whole dollars and keeps them otherwise", () => {
    expect(formatPrice(4500)).toBe("$45");
    expect(formatPrice(4550)).toBe("$45.50");
    expect(formatPrice(42570)).toBe("$425.70");
    expect(formatPrice(0)).toBe("$0");
  });
});

describe("safeCallbackUrl", () => {
  it("allows same-origin paths only", () => {
    expect(safeCallbackUrl("/account/wishlist")).toBe("/account/wishlist");
    expect(safeCallbackUrl("//evil.example")).toBe("/account");
    expect(safeCallbackUrl("/\\evil.example")).toBe("/account");
    expect(safeCallbackUrl("https://evil.example")).toBe("/account");
    expect(safeCallbackUrl(undefined, "/")).toBe("/");
  });
});

describe("storage keys", () => {
  it("rejects path traversal and odd characters", () => {
    expect(() => assertSafeKey("products/abc.webp")).not.toThrow();
    expect(() => assertSafeKey("../etc/passwd")).toThrow();
    expect(() => assertSafeKey("products/../../secret")).toThrow();
    expect(() => assertSafeKey("/absolute.webp")).toThrow();
    expect(() => assertSafeKey("products//double.webp")).toThrow();
  });
});

describe("order numbers", () => {
  it("are short, readable and avoid ambiguous characters", () => {
    for (let i = 0; i < 200; i++) {
      expect(generateOrderNumber()).toMatch(/^SB-[2-9A-HJ-NP-Z]{6}$/);
    }
  });
});

describe("slugify", () => {
  it("makes clean URL slugs", () => {
    expect(slugify("Levi's 501 — Faded Café Jeans!")).toBe("levis-501-faded-cafe-jeans");
    expect(slugify("  --  ")).toBe("");
  });
});

describe("cmToInches", () => {
  it("converts to one decimal place", () => {
    expect(cmToInches(68)).toBe("26.8");
    expect(cmToInches(2.54)).toBe("1");
  });
});

describe("addressSchema", () => {
  it("normalises optional fields to null and validates the country", () => {
    const parsed = addressSchema.parse({
      name: "Juniper Hale",
      line1: "42 Larkspur Lane",
      line2: "",
      city: "Portland",
      postalCode: "97209",
      country: "US",
    });
    expect(parsed.line2).toBeNull();
    expect(parsed.isDefault).toBe(false);
    expect(addressSchema.safeParse({ ...parsed, country: "ZZ" }).success).toBe(false);
  });
});

describe("bucketByDay", () => {
  it("fills every day of the window and sums paid orders", () => {
    const now = new Date("2026-10-29T15:00:00Z");
    const days = bucketByDay(
      [
        { paidAt: new Date("2026-10-29T09:00:00Z"), totalCents: 5000 },
        { paidAt: new Date("2026-10-29T10:00:00Z"), totalCents: 2500 },
        { paidAt: new Date("2026-10-27T10:00:00Z"), totalCents: 1000 },
        { paidAt: new Date("2026-09-01T10:00:00Z"), totalCents: 9999 }, // outside the window
        { paidAt: null, totalCents: 123 },
      ],
      7,
      now,
    );
    expect(days).toHaveLength(7);
    expect(days.at(-1)).toEqual({ date: "2026-10-29", cents: 7500, orders: 2 });
    expect(days.at(-3)).toEqual({ date: "2026-10-27", cents: 1000, orders: 1 });
    expect(days.reduce((sum, d) => sum + d.cents, 0)).toBe(8500);
  });
});
