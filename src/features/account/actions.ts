"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/features/auth/session";
import { type ActionResult, fail, invalid } from "@/lib/action-result";
import { db } from "@/lib/db";
import { idSchema } from "@/lib/validation";
import { addressSchema } from "./schemas";

const MAX_ADDRESSES = 10;

export async function saveAddress(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("Merci de vous reconnecter.");
  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const count = await db.address.count({ where: { userId: user.id } });
  if (count >= MAX_ADDRESSES) return fail(`${MAX_ADDRESSES} adresses maximum.`);

  const makeDefault = parsed.data.isDefault || count === 0;
  await db.$transaction(async (tx) => {
    if (makeDefault) {
      await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    }
    await tx.address.create({ data: { ...parsed.data, isDefault: makeDefault, userId: user.id } });
  });
  revalidatePath("/account/addresses");
  return { ok: true, message: "Adresse enregistrée." };
}

export async function deleteAddress(addressId: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  const parsed = idSchema.safeParse(addressId);
  if (!user || !parsed.success) return fail("Adresse introuvable.");
  // Scoped by userId so nobody can delete another customer's address.
  const { count } = await db.address.deleteMany({ where: { id: parsed.data, userId: user.id } });
  if (count === 0) return fail("Adresse introuvable.");
  revalidatePath("/account/addresses");
  return { ok: true, message: "Adresse supprimée." };
}

export async function setDefaultAddress(addressId: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  const parsed = idSchema.safeParse(addressId);
  if (!user || !parsed.success) return fail("Adresse introuvable.");
  const address = await db.address.findFirst({ where: { id: parsed.data, userId: user.id } });
  if (!address) return fail("Adresse introuvable.");
  await db.$transaction([
    db.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } }),
    db.address.update({ where: { id: address.id }, data: { isDefault: true } }),
  ]);
  revalidatePath("/account/addresses");
  return { ok: true, message: "Adresse par défaut mise à jour." };
}
