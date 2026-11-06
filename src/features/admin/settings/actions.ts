"use server";

import { z } from "zod";
import { type ActionResult, fail, invalid } from "@/lib/action-result";
import { db } from "@/lib/db";
import { MIN_PASSWORD_LENGTH, hashPassword, verifyPassword } from "@/lib/password";
import { getAdmin } from "../guard";

const schema = z
  .object({
    current: z.string().min(1, "Indiquez le mot de passe actuel").max(200),
    next: z.string().min(MIN_PASSWORD_LENGTH, `${MIN_PASSWORD_LENGTH} caractères minimum`).max(200),
    confirm: z.string().max(200),
  })
  .refine((v) => v.next === v.confirm, {
    message: "Les deux mots de passe ne sont pas identiques",
    path: ["confirm"],
  });

export async function changePassword(input: unknown): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return fail("Réservé aux admins.");
  const parsed = schema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const user = await db.user.findUnique({ where: { id: admin.id } });
  if (!user?.passwordHash || !(await verifyPassword(parsed.data.current, user.passwordHash))) {
    return fail("Le mot de passe actuel est incorrect.", {
      current: ["Mot de passe incorrect"],
    });
  }
  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(parsed.data.next) },
  });
  return { ok: true, message: "Mot de passe changé." };
}
