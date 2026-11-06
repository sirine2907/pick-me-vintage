"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { updateOrderStatus } from "@/features/checkout/orders";
import { OrderStatus } from "@/generated/prisma/enums";
import { type ActionResult, fail } from "@/lib/action-result";
import { db } from "@/lib/db";
import { idSchema } from "@/lib/validation";
import { getAdmin } from "../guard";

const statusSchema = z.object({ orderId: idSchema, to: z.enum(OrderStatus) });

export async function changeOrderStatus(input: unknown): Promise<ActionResult> {
  if (!(await getAdmin())) return fail("Réservé aux admins.");
  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) return fail("Commande inconnue.");

  const changed = await updateOrderStatus(db, parsed.data);
  if (!changed) return fail("Cette commande a déjà changé de statut. Rechargez la page.");
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  revalidatePath("/shop");
  const back = parsed.data.to === "CANCELLED" || parsed.data.to === "RETURNED";
  return {
    ok: true,
    message: back ? "C'est noté. Les pièces sont de nouveau en vente." : "Statut mis à jour.",
  };
}

const noteSchema = z.object({ orderId: idSchema, note: z.string().trim().max(1000) });

export async function saveOrderNote(input: unknown): Promise<ActionResult> {
  if (!(await getAdmin())) return fail("Réservé aux admins.");
  const parsed = noteSchema.safeParse(input);
  if (!parsed.success) return fail("Note trop longue (1000 caractères max).");
  await db.order.update({
    where: { id: parsed.data.orderId },
    data: { adminNote: parsed.data.note || null },
  });
  revalidatePath("/admin/orders");
  return { ok: true, message: "Note enregistrée." };
}
