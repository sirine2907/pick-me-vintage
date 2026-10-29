export const CURRENCY = "usd";

const formatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** 4500 -> "$45", 4550 -> "$45.50" */
export function formatPrice(cents: number): string {
  return formatter.format(cents / 100);
}

export function dollarsToCents(dollars: number): number {
  return Math.round(dollars * 100);
}
