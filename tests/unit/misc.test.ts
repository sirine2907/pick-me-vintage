import { describe, expect, it } from "vitest";
import { bucketByDay } from "@/features/admin/stats";
import { slugify } from "@/features/admin/products/schema";
import { safeCallbackUrl } from "@/features/auth/callback-url";
import { generateOrderNumber } from "@/features/checkout/orders";
import { addressSchema, formatPhone, normalizePhone } from "@/features/account/schemas";
import { checkoutSchema } from "@/features/checkout/schemas";
import { cmToInches } from "@/features/catalog/schemas";
import { formatPrice } from "@/lib/money";
import { assertSafeKey } from "@/lib/storage/types";

/** Intl puts (narrow) no-break spaces in prices; compare with plain spaces. */
const price = (millimes: number) => formatPrice(millimes).replace(/\s/g, " ");

describe("formatPrice", () => {
  it("shows whole dinars without decimals and keeps the 3 millime digits otherwise", () => {
    expect(price(45000)).toBe("45 DT");
    expect(price(45500)).toBe("45,500 DT");
    expect(price(1250000)).toBe("1 250 DT");
    expect(price(0)).toBe("0 DT");
  });
});

describe("Tunisian phone numbers", () => {
  it("accepts the usual ways of writing a number and keeps the 8 digits", () => {
    expect(normalizePhone("22 123 456")).toBe("22123456");
    expect(normalizePhone("+216 98 765 432")).toBe("98765432");
    expect(normalizePhone("00216-55.443.322")).toBe("55443322");
    expect(normalizePhone("71 000 000")).toBe("71000000");
  });

  it("rejects numbers that are too short, too long or not Tunisian", () => {
    expect(normalizePhone("2212345")).toBeNull();
    expect(normalizePhone("221234567")).toBeNull();
    expect(normalizePhone("02123456")).toBeNull();
    expect(normalizePhone("+33 6 12 34 56 78")).toBeNull();
    expect(normalizePhone("abc")).toBeNull();
  });

  it("formats numbers in groups for reading", () => {
    expect(formatPhone("22123456")).toBe("22 123 456");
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
      expect(generateOrderNumber()).toMatch(/^PMV-[2-9A-HJ-NP-Z]{6}$/);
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
  it("normalises the phone, turns empty optional fields into null and checks the governorate", () => {
    const parsed = addressSchema.parse({
      name: "Yasmine Ben Salah",
      phone: "+216 22 123 456",
      governorate: "Tunis",
      city: "La Marsa",
      line1: "12 rue Habib Thameur",
      line2: "",
      postalCode: "",
    });
    expect(parsed.phone).toBe("22123456");
    expect(parsed.line2).toBeNull();
    expect(parsed.postalCode).toBeNull();
    expect(parsed.isDefault).toBe(false);
    expect(addressSchema.safeParse({ ...parsed, governorate: "Paris" }).success).toBe(false);
    expect(addressSchema.safeParse({ ...parsed, postalCode: "123" }).success).toBe(false);
  });
});

describe("checkoutSchema", () => {
  const base = {
    name: "Ines Trabelsi",
    phone: "98765432",
    governorate: "Sfax",
    city: "Sfax Ville",
    line1: "Route de Tunis km 4",
  };

  it("works without an email or a note", () => {
    const parsed = checkoutSchema.parse({ ...base, email: "", note: "" });
    expect(parsed.email).toBeNull();
    expect(parsed.note).toBeNull();
  });

  it("checks the email when one is given", () => {
    expect(checkoutSchema.safeParse({ ...base, email: "nope" }).success).toBe(false);
    expect(checkoutSchema.parse({ ...base, email: " Ines@Example.com " }).email).toBe(
      "ines@example.com",
    );
  });
});

describe("bucketByDay", () => {
  it("fills every day of the window and sums paid orders", () => {
    const now = new Date("2026-10-29T15:00:00Z");
    const days = bucketByDay(
      [
        { deliveredAt: new Date("2026-10-29T09:00:00Z"), totalMillimes: 5000 },
        { deliveredAt: new Date("2026-10-29T10:00:00Z"), totalMillimes: 2500 },
        { deliveredAt: new Date("2026-10-27T10:00:00Z"), totalMillimes: 1000 },
        { deliveredAt: new Date("2026-09-01T10:00:00Z"), totalMillimes: 9999 }, // outside the window
        { deliveredAt: null, totalMillimes: 123 },
      ],
      7,
      now,
    );
    expect(days).toHaveLength(7);
    expect(days.at(-1)).toEqual({ date: "2026-10-29", millimes: 7500, orders: 2 });
    expect(days.at(-3)).toEqual({ date: "2026-10-27", millimes: 1000, orders: 1 });
    expect(days.reduce((sum, d) => sum + d.millimes, 0)).toBe(8500);
  });
});
