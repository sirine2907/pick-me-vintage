import { describe, expect, it } from "vitest";
import {
  CHECKOUT_HOLD_MS,
  CHECKOUT_SESSION_MS,
  RESERVATION_MS,
  describeCountdown,
  formatCountdown,
  isReservationActive,
  remainingMs,
  reservationExpiry,
} from "@/features/cart/reservation-time";
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  SHIPPING_FLAT_CENTS,
  computeCartTotals,
} from "@/features/cart/totals";

describe("computeCartTotals", () => {
  it("is all zeros for an empty bag (no shipping on nothing)", () => {
    expect(computeCartTotals([])).toEqual({
      itemCount: 0,
      subtotalCents: 0,
      shippingCents: 0,
      totalCents: 0,
      freeShippingRemainingCents: 0,
    });
  });

  it("adds flat shipping under the threshold", () => {
    const totals = computeCartTotals([{ priceCents: 4500 }, { priceCents: 3000 }]);
    expect(totals.subtotalCents).toBe(7500);
    expect(totals.shippingCents).toBe(SHIPPING_FLAT_CENTS);
    expect(totals.totalCents).toBe(7500 + SHIPPING_FLAT_CENTS);
    expect(totals.freeShippingRemainingCents).toBe(FREE_SHIPPING_THRESHOLD_CENTS - 7500);
  });

  it("ships free at exactly the threshold", () => {
    const totals = computeCartTotals([{ priceCents: FREE_SHIPPING_THRESHOLD_CENTS }]);
    expect(totals.shippingCents).toBe(0);
    expect(totals.totalCents).toBe(FREE_SHIPPING_THRESHOLD_CENTS);
    expect(totals.freeShippingRemainingCents).toBe(0);
  });

  it("rejects fractional or negative prices", () => {
    expect(() => computeCartTotals([{ priceCents: 10.5 }])).toThrow();
    expect(() => computeCartTotals([{ priceCents: -1 }])).toThrow();
  });
});

describe("reservation timing", () => {
  const now = new Date("2026-10-29T12:00:00Z");

  it("holds a piece for 15 minutes", () => {
    expect(RESERVATION_MS).toBe(15 * 60 * 1000);
    expect(reservationExpiry(now).toISOString()).toBe("2026-10-29T12:15:00.000Z");
  });

  it("expires exactly at the boundary, not a millisecond later", () => {
    const expiresAt = reservationExpiry(now);
    expect(isReservationActive(expiresAt, new Date(expiresAt.getTime() - 1))).toBe(true);
    expect(isReservationActive(expiresAt, expiresAt)).toBe(false);
    expect(isReservationActive(expiresAt.toISOString(), new Date(expiresAt.getTime() + 1))).toBe(
      false,
    );
  });

  it("never reports negative time remaining", () => {
    expect(remainingMs(now, new Date(now.getTime() + 5000))).toBe(0);
    expect(remainingMs(reservationExpiry(now), now)).toBe(RESERVATION_MS);
  });

  it("formats the countdown as m:ss, rounding up partial seconds", () => {
    expect(formatCountdown(RESERVATION_MS)).toBe("15:00");
    expect(formatCountdown(754_000)).toBe("12:34");
    expect(formatCountdown(59_001)).toBe("1:00");
    expect(formatCountdown(500)).toBe("0:01");
    expect(formatCountdown(-10)).toBe("0:00");
  });

  it("describes time left for screen readers", () => {
    expect(describeCountdown(10 * 60_000)).toBe("10 minutes left");
    expect(describeCountdown(30_000)).toBe("Less than a minute left");
    expect(describeCountdown(0)).toBe("Your hold has expired");
  });

  it("extends holds past the payment session so a paying shopper never loses a piece", () => {
    expect(CHECKOUT_SESSION_MS).toBeGreaterThanOrEqual(30 * 60 * 1000); // Stripe's minimum
    expect(CHECKOUT_HOLD_MS).toBeGreaterThan(CHECKOUT_SESSION_MS);
  });
});
