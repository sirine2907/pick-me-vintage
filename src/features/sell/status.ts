import type { SellRequestStatus } from "@/generated/prisma/enums";

export const SELL_STATUS: Record<SellRequestStatus, { label: string; className: string }> = {
  SUBMITTED: { label: "Reçue", className: "bg-sand" },
  REVIEWING: { label: "En cours d'examen", className: "bg-rose/40" },
  ACCEPTED: { label: "Offre faite", className: "bg-sage/50" },
  DECLINED: { label: "Pas cette fois", className: "bg-muted text-muted-foreground" },
};
