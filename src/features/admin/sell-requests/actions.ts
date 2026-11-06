"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type ActionResult, fail, invalid } from "@/lib/action-result";
import { db } from "@/lib/db";
import { getAdmin } from "../guard";

const reviewSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["SUBMITTED", "REVIEWING", "ACCEPTED", "DECLINED"]),
  offer: z
    .union([z.literal(""), z.coerce.number().min(0).max(10000)])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : Math.round(Number(v) * 1000))),
  adminNotes: z.string().trim().max(600).optional(),
});

export async function reviewSellRequest(input: unknown): Promise<ActionResult> {
  if (!(await getAdmin())) return fail("Réservé aux admins.");
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { id, offer, adminNotes, status } = parsed.data;
  if (status === "ACCEPTED" && !offer) return fail("Indiquez le montant de l'offre pour accepter.");

  await db.sellRequest.update({
    where: { id },
    data: { status, offerMillimes: offer, adminNotes: adminNotes || null },
  });
  revalidatePath("/admin/sell-requests");
  return { ok: true, message: "C'est enregistré." };
}
