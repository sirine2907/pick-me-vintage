import { z } from "zod";

/** The 24 governorates of Tunisia, in alphabetical order. */
export const GOVERNORATES = [
  "Ariana",
  "Béja",
  "Ben Arous",
  "Bizerte",
  "Gabès",
  "Gafsa",
  "Jendouba",
  "Kairouan",
  "Kasserine",
  "Kébili",
  "Le Kef",
  "Mahdia",
  "La Manouba",
  "Médenine",
  "Monastir",
  "Nabeul",
  "Sfax",
  "Sidi Bouzid",
  "Siliana",
  "Sousse",
  "Tataouine",
  "Tozeur",
  "Tunis",
  "Zaghouan",
] as const;

export type Governorate = (typeof GOVERNORATES)[number];

/**
 * Turns "+216 22 123 456", "0021622123456" or "22.123.456" into "22123456".
 * Returns null when it is not an 8-digit Tunisian number.
 */
export function normalizePhone(input: string): string | null {
  let digits = input.replace(/[\s.\-()]/g, "");
  if (digits.startsWith("+216")) digits = digits.slice(4);
  else if (digits.startsWith("00216")) digits = digits.slice(5);
  return /^[2-9]\d{7}$/.test(digits) ? digits : null;
}

/** "22123456" -> "22 123 456" */
export function formatPhone(phone: string): string {
  return phone.length === 8 ? `${phone.slice(0, 2)} ${phone.slice(2, 5)} ${phone.slice(5)}` : phone;
}

export const phoneSchema = z
  .string({ error: "Indiquez un numéro de téléphone" })
  .trim()
  .transform((value, ctx) => {
    const phone = normalizePhone(value);
    if (!phone) {
      ctx.addIssue({ code: "custom", message: "Numéro tunisien à 8 chiffres, ex. 22 123 456" });
      return z.NEVER;
    }
    return phone;
  });

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);

export const addressSchema = z.object({
  name: z.string().trim().min(2, "Indiquez le nom et prénom").max(80),
  phone: phoneSchema,
  governorate: z.enum(GOVERNORATES, { error: "Choisissez un gouvernorat" }),
  city: z.string().trim().min(2, "Indiquez la ville ou la délégation").max(80),
  line1: z.string().trim().min(3, "Indiquez l'adresse (rue, numéro, quartier)").max(160),
  line2: optionalText(120),
  postalCode: z
    .string()
    .trim()
    .regex(/^(\d{4})?$/, "Le code postal a 4 chiffres")
    .nullish()
    .transform((v) => v || null),
  isDefault: z.boolean().default(false),
});

export type AddressInput = z.input<typeof addressSchema>;
