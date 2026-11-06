import type { OrderStatus } from "@/generated/prisma/enums";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PLACED: "Reçue · on vous appelle",
  CONFIRMED: "Confirmée · en préparation",
  SHIPPED: "Chez le livreur",
  DELIVERED: "Livrée",
  CANCELLED: "Annulée",
  RETURNED: "Retournée",
};

/** Shorter labels for the admin, plus the button text that moves an order there. */
export const ADMIN_STATUS: Record<OrderStatus, { label: string; action: string }> = {
  PLACED: { label: "À confirmer", action: "Remettre à confirmer" },
  CONFIRMED: { label: "Confirmée", action: "Confirmée par téléphone" },
  SHIPPED: { label: "Expédiée", action: "Remise au livreur" },
  DELIVERED: { label: "Livrée · payée", action: "Livrée, argent reçu" },
  CANCELLED: { label: "Annulée", action: "Annuler" },
  RETURNED: { label: "Retour", action: "Colis retourné" },
};

/** The happy path, used to draw the tracking timeline. */
export const ORDER_STEPS: OrderStatus[] = ["PLACED", "CONFIRMED", "SHIPPED", "DELIVERED"];
