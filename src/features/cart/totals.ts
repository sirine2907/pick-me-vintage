/** Flat-rate shipping, free above a threshold. All amounts in cents. */
export const SHIPPING_FLAT_CENTS = 695;
export const FREE_SHIPPING_THRESHOLD_CENTS = 15000;

export type CartLine = { priceCents: number };

export type CartTotals = {
  itemCount: number;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  /** How much more to spend for free shipping (0 once reached). */
  freeShippingRemainingCents: number;
};

export function computeCartTotals(lines: readonly CartLine[]): CartTotals {
  for (const line of lines) {
    if (!Number.isInteger(line.priceCents) || line.priceCents < 0) {
      throw new Error(`Invalid line price: ${line.priceCents}`);
    }
  }

  const subtotalCents = lines.reduce((sum, line) => sum + line.priceCents, 0);
  const qualifiesForFree = subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS;
  const shippingCents = lines.length === 0 || qualifiesForFree ? 0 : SHIPPING_FLAT_CENTS;

  return {
    itemCount: lines.length,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    freeShippingRemainingCents:
      lines.length === 0 || qualifiesForFree ? 0 : FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents,
  };
}
