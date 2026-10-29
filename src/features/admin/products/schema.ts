import { z } from "zod";
import { COLOR_NAMES, CONDITIONS, ERAS, SIZES } from "@/features/catalog/constants";
import { measurementSchema } from "@/features/catalog/schemas";

export const PRODUCT_STATUSES = ["DRAFT", "AVAILABLE", "SOLD", "ARCHIVED"] as const;

export const productFormSchema = z.object({
  title: z.string().trim().min(3, "At least 3 characters").max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes")
    .max(100)
    .optional()
    .or(z.literal("")),
  description: z.string().trim().min(20, "Write at least a sentence or two").max(3000),
  brand: z.string().trim().min(1, "Required (use “Unbranded” if none)").max(60),
  categoryId: z.string().min(1, "Choose a category"),
  size: z.enum(SIZES, { error: "Choose a size" }),
  sizeNote: z.string().trim().max(120).optional(),
  color: z.enum(COLOR_NAMES, { error: "Choose a colour" }),
  era: z.enum(ERAS, { error: "Choose an era" }),
  fabric: z.string().trim().min(2, "Required").max(120),
  condition: z.enum(CONDITIONS, { error: "Choose a condition" }),
  conditionNotes: z.string().trim().max(600).optional(),
  price: z.coerce.number({ error: "Enter a price" }).min(1, "At least $1").max(10000),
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
