import { z } from "zod";
import { COLOR_NAMES, CONDITIONS, ERAS, SIZES } from "@/features/catalog/constants";
import { measurementSchema } from "@/features/catalog/schemas";

export const PRODUCT_STATUSES = ["DRAFT", "AVAILABLE", "SOLD", "ARCHIVED"] as const;

export const PRODUCT_STATUS_LABELS: Record<(typeof PRODUCT_STATUSES)[number], string> = {
  DRAFT: "Brouillon",
  AVAILABLE: "En vente",
  SOLD: "Vendue",
  ARCHIVED: "Archivée",
};

export const productFormSchema = z.object({
  title: z.string().trim().min(3, "3 caractères minimum").max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Minuscules, chiffres et tirets seulement")
    .max(100)
    .optional()
    .or(z.literal("")),
  description: z.string().trim().min(20, "Écrivez au moins une ou deux phrases").max(3000),
  brand: z.string().trim().min(1, "Obligatoire (« Sans marque » si aucune)").max(60),
  categoryId: z.string().min(1, "Choisissez une catégorie"),
  size: z.enum(SIZES, { error: "Choisissez une taille" }),
  sizeNote: z.string().trim().max(120).optional(),
  color: z.enum(COLOR_NAMES, { error: "Choisissez une couleur" }),
  era: z.enum(ERAS, { error: "Choisissez une époque" }),
  fabric: z.string().trim().min(2, "Obligatoire").max(120),
  condition: z.enum(CONDITIONS, { error: "Choisissez un état" }),
  conditionNotes: z.string().trim().max(600).optional(),
  price: z.coerce.number({ error: "Indiquez un prix" }).min(1, "1 DT minimum").max(100000),
  status: z.enum(PRODUCT_STATUSES),
  dropId: z.string().optional(),
  editIds: z.array(z.string()).default([]),
  measurements: z.array(measurementSchema).max(12),
});

export type ProductFormInput = z.input<typeof productFormSchema>;
export type ProductFormValues = z.output<typeof productFormSchema>;

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 90);
}
