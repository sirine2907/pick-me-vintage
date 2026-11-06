import { z } from "zod";
import { phoneSchema } from "@/features/account/schemas";
import { CONDITIONS, ERAS } from "@/features/catalog/constants";

export const SELL_CATEGORIES = [
  "Robes",
  "Hauts & chemises",
  "Mailles",
  "Vestes & manteaux",
  "Jeans & pantalons",
  "Jupes",
  "Sacs",
  "Chaussures",
  "Accessoires",
] as const;

export const MAX_SELL_PHOTOS = 6;

export const sellRequestSchema = z.object({
  contactName: z.string().trim().min(2, "Indiquez votre nom").max(80),
  phone: phoneSchema,
  title: z.string().trim().min(3, "Donnez-lui un petit nom").max(80),
  brand: z.string().trim().min(1, "La marque, ou « Sans marque »").max(60),
  category: z.enum(SELL_CATEGORIES, { error: "Choisissez une catégorie" }),
  size: z.string().trim().min(1, "La taille indiquée sur l'étiquette").max(30),
  era: z
    .enum(ERAS)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  condition: z.enum(CONDITIONS, { error: "Choisissez un état" }),
  description: z
    .string()
    .trim()
    .min(20, "Dites-nous en un peu plus (20 caractères minimum)")
    .max(1500),
  askingPrice: z
    .union([z.literal(""), z.coerce.number().min(1).max(10000)])
    .optional()
    .transform((v) => (v === "" || v === undefined ? undefined : Math.round(Number(v) * 1000))),
});

export type SellRequestInput = z.input<typeof sellRequestSchema>;
