import "server-only";
import sharp, { type Sharp } from "sharp";
import { storage } from "./storage";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ACCEPTED = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export class UploadError extends Error {}

export type StoredImage = {
  key: string;
  width: number;
  height: number;
  blurDataUrl: string;
};

/**
 * Validates an uploaded photo by its actual content (not just the declared
 * type), strips metadata such as GPS EXIF, resizes it and stores it as WebP.
 */
export async function processAndStoreImage(file: File, prefix: string): Promise<StoredImage> {
  if (!ACCEPTED.has(file.type))
    throw new UploadError(`${file.name}: use a JPEG, PNG, WebP or AVIF photo.`);
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError(`${file.name} dépasse 8 Mo.`);

  const input = Buffer.from(await file.arrayBuffer());
  let image: Sharp;
  try {
    image = sharp(input, { failOn: "error", limitInputPixels: 40_000_000 }).rotate();
    const meta = await image.metadata();
    if (!meta.format || !["jpeg", "png", "webp", "avif", "heif"].includes(meta.format)) {
      throw new Error("unsupported");
    }
  } catch {
    throw new UploadError(`${file.name} n'a pas l'air d'être une image valide.`);
  }

  // sharp drops EXIF/GPS metadata by default when re-encoding.
  const resized = image.resize({
    width: 1600,
    height: 2000,
    fit: "inside",
    withoutEnlargement: true,
  });
  const { data, info } = await resized
    .clone()
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });
  const blur = await resized.clone().resize(12).webp({ quality: 40 }).toBuffer();

  const key = `${prefix}/${crypto.randomUUID()}.webp`;
  await storage().put(key, data, "image/webp");
  return {
    key,
    width: info.width,
    height: info.height,
    blurDataUrl: `data:image/webp;base64,${blur.toString("base64")}`,
  };
}

export function filesFrom(formData: FormData, name: string): File[] {
  return formData
    .getAll(name)
    .filter((value): value is File => value instanceof File && value.size > 0);
}
