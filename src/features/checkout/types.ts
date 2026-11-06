/** Delivery address saved on the order (a snapshot, so later edits don't change it). */
export type ShippingAddress = {
  name: string;
  phone: string;
  governorate: string;
  city: string;
  line1: string;
  line2?: string | null;
  postalCode?: string | null;
};

export function formatAddress(address: ShippingAddress): string {
  return [
    address.line1,
    address.line2,
    [address.postalCode, address.city].filter(Boolean).join(" "),
    address.governorate,
  ]
    .filter(Boolean)
    .join(", ");
}
