import type { SellRequestStatus } from "@/generated/prisma/enums";

export const SELL_STATUS: Record<SellRequestStatus, { label: string; className: string }> = {
  SUBMITTED: { label: "Received", className: "bg-sand" },
  REVIEWING: { label: "Being reviewed", className: "bg-rose/40" },
  ACCEPTED: { label: "Offer made", className: "bg-sage/50" },
  DECLINED: { label: "Not this time", className: "bg-muted text-muted-foreground" },
};
