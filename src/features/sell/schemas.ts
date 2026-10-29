import { z } from "zod";
import { CONDITIONS, ERAS } from "@/features/catalog/constants";

export const SELL_CATEGORIES = [
  "Dresses",
  "Tops & Blouses",
  "Knitwear",
  "Outerwear",
  "Denim & Trousers",
  "Skirts",
  "Bags",
  "Shoes",
  "Accessories",
] as const;

export const MAX_SELL_PHOTOS = 6;

export const sellRequestSchema = z.object({
  title: z.string().trim().min(3, "Give it a short name").max(80),
  brand: z.string().trim().min(1, "Brand, or “Unbranded”").max(60),
  category: z.enum(SELL_CATEGORIES, { error: "Choose a category" }),
  size: z.string().trim().min(1, "Add the size on the label").max(30),
  era: z
    .enum(ERAS)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  condition: z.enum(CONDITIONS, { error: "Choose a condition" }),
  description: z
    .string()
    .trim()
    .min(20, "Tell us a little more (at least 20 characters)")
    .max(1500),
  askingPrice: z
    .union([z.literal(""), z.coerce.number().min(1).max(5000)])
    .optional()
    .transform((v) => (v === "" || v === undefined ? undefined : Math.round(Number(v) * 100))),
});

export type SellRequestInput = z.input<typeof sellRequestSchema>;
