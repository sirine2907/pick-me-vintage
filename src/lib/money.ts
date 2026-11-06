/**
 * Prices are stored as whole millimes (1 dinar = 1000 millimes) so the
 * database never has to deal with decimals.
 */
export const CURRENCY = "TND";

const whole = new Intl.NumberFormat("fr-TN", {
  style: "currency",
  currency: "TND",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const exact = new Intl.NumberFormat("fr-TN", {
  style: "currency",
  currency: "TND",
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

/** 45000 -> "45 DT", 45500 -> "45,500 DT" */
export function formatPrice(millimes: number): string {
  return millimes % 1000 === 0 ? whole.format(millimes / 1000) : exact.format(millimes / 1000);
}

export function dinarsToMillimes(dinars: number): number {
  return Math.round(dinars * 1000);
}

export function millimesToDinars(millimes: number): number {
  return millimes / 1000;
}
