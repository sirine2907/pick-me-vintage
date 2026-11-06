/**
 * Flat delivery fee anywhere in Tunisia, free above a threshold.
 * All amounts in millimes (8000 = 8 DT). Change these two numbers to change the fees.
 */
export const SHIPPING_FLAT_MILLIMES = 8000;
export const FREE_SHIPPING_THRESHOLD_MILLIMES = 200000;

export type CartLine = { priceMillimes: number };

export type CartTotals = {
  itemCount: number;
  subtotalMillimes: number;
  shippingMillimes: number;
  totalMillimes: number;
  /** How much more to spend for free shipping (0 once reached). */
  freeShippingRemainingMillimes: number;
};

export function computeCartTotals(lines: readonly CartLine[]): CartTotals {
  for (const line of lines) {
    if (!Number.isInteger(line.priceMillimes) || line.priceMillimes < 0) {
      throw new Error(`Invalid line price: ${line.priceMillimes}`);
    }
  }

  const subtotalMillimes = lines.reduce((sum, line) => sum + line.priceMillimes, 0);
  const qualifiesForFree = subtotalMillimes >= FREE_SHIPPING_THRESHOLD_MILLIMES;
  const shippingMillimes = lines.length === 0 || qualifiesForFree ? 0 : SHIPPING_FLAT_MILLIMES;

  return {
    itemCount: lines.length,
    subtotalMillimes,
    shippingMillimes,
    totalMillimes: subtotalMillimes + shippingMillimes,
    freeShippingRemainingMillimes:
      lines.length === 0 || qualifiesForFree
        ? 0
        : FREE_SHIPPING_THRESHOLD_MILLIMES - subtotalMillimes,
  };
}
