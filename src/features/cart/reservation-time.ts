/**
 * Pure time helpers for reservations, shared by the server (deciding whether a
 * hold is still valid) and the client countdown.
 */

export const RESERVATION_MINUTES = 15;
export const RESERVATION_MS = RESERVATION_MINUTES * 60 * 1000;

/** Opening the checkout form gives the shopper 20 minutes to fill it in. */
export const CHECKOUT_HOLD_MS = 20 * 60 * 1000;
/** A hold can never last more than an hour in total. */
export const MAX_HOLD_MS = 60 * 60 * 1000;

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

/** Spoken form for screen readers, e.g. "Encore 12 minutes". */
export function describeCountdown(ms: number): string {
  const minutes = Math.ceil(Math.max(0, ms) / 60_000);
  if (ms <= 0) return "Votre réservation a expiré";
  if (minutes <= 1) return "Moins d'une minute";
  return `Encore ${minutes} minutes`;
}
