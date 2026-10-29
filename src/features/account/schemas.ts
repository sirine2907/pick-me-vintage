import { z } from "zod";

export const COUNTRIES = {
  US: "United States",
  CA: "Canada",
  GB: "United Kingdom",
  IE: "Ireland",
  FR: "France",
  DE: "Germany",
  NL: "Netherlands",
  BE: "Belgium",
  ES: "Spain",
  IT: "Italy",
  AU: "Australia",
} as const;

export type CountryCode = keyof typeof COUNTRIES;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);

export const addressSchema = z.object({
  name: z.string().trim().min(2, "Please enter the recipient's name").max(80),
  line1: z.string().trim().min(3, "Please enter a street address").max(120),
  line2: optionalText(120),
  city: z.string().trim().min(2, "Please enter a city").max(80),
  region: optionalText(80),
  postalCode: z
    .string()
    .trim()
    .min(2, "Please enter a postal code")
    .max(12)
    .regex(/^[A-Za-z0-9 -]+$/, "Letters, numbers, spaces and dashes only"),
  country: z.enum(Object.keys(COUNTRIES) as [CountryCode, ...CountryCode[]], {
    error: "Please choose a country we ship to",
  }),
  phone: optionalText(24),
  isDefault: z.boolean().default(false),
});

export type AddressInput = z.input<typeof addressSchema>;
