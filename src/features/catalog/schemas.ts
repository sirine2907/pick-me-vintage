import { z } from "zod";

export const measurementSchema = z.object({
  label: z.string().trim().min(1, "Ajoutez un nom").max(40),
  cm: z.coerce.number().positive("Doit être supérieur à 0").max(300),
});

export const measurementsSchema = z.array(measurementSchema).max(12);

export type Measurement = z.infer<typeof measurementSchema>;

export function cmToInches(cm: number): string {
  return (cm / 2.54).toFixed(1).replace(/\.0$/, "");
}
