import { describe, expect, it } from "vitest";
import {
  CHECKOUT_HOLD_MS,
  MAX_HOLD_MS,
  RESERVATION_MS,
  describeCountdown,
  formatCountdown,
  isReservationActive,
  remainingMs,
  reservationExpiry,
} from "@/features/cart/reservation-time";
import {
  FREE_SHIPPING_THRESHOLD_MILLIMES,
  SHIPPING_FLAT_MILLIMES,
  computeCartTotals,
} from "@/features/cart/totals";

describe("computeCartTotals", () => {
  it("is all zeros for an empty bag (no shipping on nothing)", () => {
    expect(computeCartTotals([])).toEqual({
      itemCount: 0,
      subtotalMillimes: 0,
      shippingMillimes: 0,
      totalMillimes: 0,
      freeShippingRemainingMillimes: 0,
    });
  });

  it("adds flat shipping under the threshold", () => {
    const totals = computeCartTotals([{ priceMillimes: 4500 }, { priceMillimes: 3000 }]);
    expect(totals.subtotalMillimes).toBe(7500);
    expect(totals.shippingMillimes).toBe(SHIPPING_FLAT_MILLIMES);
    expect(totals.totalMillimes).toBe(7500 + SHIPPING_FLAT_MILLIMES);
    expect(totals.freeShippingRemainingMillimes).toBe(FREE_SHIPPING_THRESHOLD_MILLIMES - 7500);
  });

  it("ships free at exactly the threshold", () => {
    const totals = computeCartTotals([{ priceMillimes: FREE_SHIPPING_THRESHOLD_MILLIMES }]);
    expect(totals.shippingMillimes).toBe(0);
    expect(totals.totalMillimes).toBe(FREE_SHIPPING_THRESHOLD_MILLIMES);
    expect(totals.freeShippingRemainingMillimes).toBe(0);
  });

  it("rejects fractional or negative prices", () => {
    expect(() => computeCartTotals([{ priceMillimes: 10.5 }])).toThrow();
    expect(() => computeCartTotals([{ priceMillimes: -1 }])).toThrow();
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
    expect(describeCountdown(10 * 60_000)).toBe("Encore 10 minutes");
    expect(describeCountdown(30_000)).toBe("Moins d'une minute");
    expect(describeCountdown(0)).toBe("Votre réservation a expiré");
  });

  it("gives more time at checkout, but never lets a hold last forever", () => {
    expect(CHECKOUT_HOLD_MS).toBeGreaterThan(RESERVATION_MS);
    expect(MAX_HOLD_MS).toBeGreaterThan(CHECKOUT_HOLD_MS);
  });
});
