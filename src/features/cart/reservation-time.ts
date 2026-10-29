/**
 * Pure time helpers for reservations, shared by the server (deciding whether a
 * hold is still valid) and the client countdown.
 */

export const RESERVATION_MINUTES = 15;
export const RESERVATION_MS = RESERVATION_MINUTES * 60 * 1000;

/**
 * Stripe Checkout sessions must live at least 30 minutes, so when a shopper
 * starts checkout we extend the hold to cover the whole session plus a margin.
 */
export const CHECKOUT_SESSION_MS = 30 * 60 * 1000;
export const CHECKOUT_HOLD_MS = CHECKOUT_SESSION_MS + 2 * 60 * 1000;

export function reservationExpiry(now: Date = new Date(), durationMs = RESERVATION_MS): Date {
  return new Date(now.getTime() + durationMs);
}

export function isReservationActive(expiresAt: Date | string, now: Date = new Date()): boolean {
  return new Date(expiresAt).getTime() > now.getTime();
}

export function remainingMs(expiresAt: Date | string, now: Date = new Date()): number {
  return Math.max(0, new Date(expiresAt).getTime() - now.getTime());
}

/** 754_000 -> "12:34" */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/** Spoken form for screen readers, e.g. "12 minutes left". */
export function describeCountdown(ms: number): string {
  const minutes = Math.ceil(Math.max(0, ms) / 60_000);
  if (ms <= 0) return "Your hold has expired";
  if (minutes <= 1) return "Less than a minute left";
  return `${minutes} minutes left`;
}
