import { z } from "zod";
import { addressSchema } from "@/features/account/schemas";

export const checkoutSchema = addressSchema.omit({ isDefault: true }).extend({
  email: z
    .union([
      z.literal(""),
      z.string().trim().toLowerCase().pipe(z.email("Adresse email invalide").max(254)),
    ])
    .optional()
    .transform((v) => v || null),
  note: z
    .string()
    .trim()
    .max(300, "300 caractères maximum")
    .optional()
    .transform((v) => v || null),
});

export type CheckoutInput = z.input<typeof checkoutSchema>;
