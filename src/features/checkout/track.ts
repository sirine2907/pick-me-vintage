"use server";

import { z } from "zod";
import { normalizePhone } from "@/features/account/schemas";
import type { OrderStatus } from "@/generated/prisma/enums";
import { type ActionResult, fail } from "@/lib/action-result";
import { db } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export type TrackedOrder = {
  number: string;
  status: OrderStatus;
  createdAt: string;
  confirmedAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  items: { title: string; priceMillimes: number }[];
  totalMillimes: number;
};

const schema = z.object({
  number: z.string().trim().toUpperCase().max(20),
  phone: z.string().max(30),
});

/** Looks an order up by its number + the phone it was placed with. */
export async function trackOrder(input: unknown): Promise<ActionResult<TrackedOrder>> {
  const limit = await rateLimit("trackOrder", await clientIp());
  if (!limit.ok) return fail("Trop de recherches. Réessayez dans quelques minutes.");

  const parsed = schema.safeParse(input);
  const phone = parsed.success ? normalizePhone(parsed.data.phone) : null;
  if (!parsed.success || !phone) return fail("Vérifiez le numéro de commande et le téléphone.");

  // Accept "PMV-7K3Q9X", "pmv 7k3q9x" or just "7K3Q9X".
  const code = parsed.data.number.replace(/[\s-]/g, "").replace(/^PMV/, "");
  const number = `PMV-${code}`;
  const order = await db.order.findFirst({
    where: { number, phone },
    include: { items: { select: { title: true, priceMillimes: true } } },
  });
  // Same message whether the number or the phone is wrong.
  if (!order) return fail("Aucune commande ne correspond à ce numéro et ce téléphone.");

  return {
    ok: true,
    data: {
      number: order.number,
      status: order.status,
      createdAt: order.createdAt.toISOString(),
      confirmedAt: order.confirmedAt?.toISOString() ?? null,
      shippedAt: order.shippedAt?.toISOString() ?? null,
      deliveredAt: order.deliveredAt?.toISOString() ?? null,
      items: order.items,
      totalMillimes: order.totalMillimes,
    },
  };
}
