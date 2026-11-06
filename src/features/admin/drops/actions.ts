"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type ActionResult, fail, invalid } from "@/lib/action-result";
import { db } from "@/lib/db";
import { idSchema } from "@/lib/validation";
import { getAdmin } from "../guard";
import { slugify } from "../products/schema";

import { DROP_TONES } from "./constants";

const dropSchema = z
  .object({
    id: z.string().optional(),
    title: z.string().trim().min(3).max(80),
    subtitle: z.string().trim().min(2).max(80),
    description: z.string().trim().min(10).max(600),
    startsAt: z.coerce.date({ error: "Choisissez une date d'ouverture" }),
    endsAt: z
      .union([z.literal(""), z.coerce.date()])
      .optional()
      .transform((v) => (v === "" || v === undefined ? null : v)),
    tone: z.enum(DROP_TONES),
    featured: z.boolean().default(false),
  })
  .refine((d) => !d.endsAt || d.endsAt > d.startsAt, {
    message: "La fermeture doit être après l'ouverture",
    path: ["endsAt"],
  });

export async function saveDrop(input: unknown): Promise<ActionResult> {
  if (!(await getAdmin())) return fail("Réservé aux admins.");
  const parsed = dropSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { id, ...data } = parsed.data;

  await db.$transaction(async (tx) => {
    // Only one drop headlines the home page at a time.
    if (data.featured)
      await tx.drop.updateMany({ where: { featured: true }, data: { featured: false } });
    if (id) {
      await tx.drop.update({ where: { id }, data });
    } else {
      let slug = slugify(data.title) || "drop";
      if (await tx.drop.findUnique({ where: { slug } }))
        slug = `${slug}-${Date.now().toString(36)}`;
      await tx.drop.create({ data: { ...data, slug } });
    }
  });
  revalidatePath("/admin/drops");
  return { ok: true, message: id ? "Drop modifié." : "Drop créé." };
}

export async function deleteDrop(dropId: unknown): Promise<ActionResult> {
  if (!(await getAdmin())) return fail("Réservé aux admins.");
  const parsed = idSchema.safeParse(dropId);
  if (!parsed.success) return fail("Drop inconnu.");
  // Products keep existing; their dropId is nulled by the relation (SetNull).
  await db.drop.delete({ where: { id: parsed.data } }).catch(() => null);
  revalidatePath("/admin/drops");
  return { ok: true, message: "Drop supprimé. Ses pièces restent dans la boutique." };
}
