import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Adresse email invalide.").max(254));

export const idSchema = z.string().min(1).max(64);
