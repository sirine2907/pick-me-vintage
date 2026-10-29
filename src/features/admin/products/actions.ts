"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { notifySimilarItemSubscribers } from "@/features/alerts/notify";
import { type ActionResult, fail, invalid } from "@/lib/action-result";
import { db } from "@/lib/db";
import { UploadError, filesFrom, processAndStoreImage } from "@/lib/images";
import { storage } from "@/lib/storage";
import { idSchema } from "@/lib/validation";
import { getAdmin } from "../guard";
import { productFormSchema, slugify } from "./schema";

const MAX_IMAGES = 8;

const payloadSchema = z.object({
  id: z.string().optional(),
  values: productFormSchema,
  /** Existing images to keep, in display order. */
  keep: z
    .array(z.object({ id: z.string(), alt: z.string().trim().min(1).max(200) }))
    .max(MAX_IMAGES),
});

async function uniqueSlug(base: string, excludeId?: string) {
  let slug = base || "piece";
  for (let i = 2; ; i++) {
    const clash = await db.product.findFirst({
      where: { slug, ...(excludeId && { id: { not: excludeId } }) },
      select: { id: true },
    });
    if (!clash) return slug;
    slug = `${base}-${i}`;
  }
}

export async function saveProduct(formData: FormData): Promise<ActionResult<{ id: string }>> {
  if (!(await getAdmin())) return fail("You need to be an admin to do that.");

  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return fail("Malformed request.");
  }
  const parsed = payloadSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  const { id, values, keep } = parsed.data;

  const existing = id
    ? await db.product.findUnique({ where: { id }, include: { images: true } })
    : null;
  if (id && !existing) return fail("That product no longer exists.");

  const files = filesFrom(formData, "images");
  if (keep.length + files.length === 0) return fail("Add at least one photo.");
  if (keep.length + files.length > MAX_IMAGES)
    return fail(`Up to ${MAX_IMAGES} photos per product.`);

  let uploaded;
  try {
    uploaded = await Promise.all(files.map((file) => processAndStoreImage(file, "products")));
  } catch (error) {
    if (error instanceof UploadError) return fail(error.message);
    throw error;
  }

  const slug = await uniqueSlug(values.slug || slugify(values.title), id);
  const { price, editIds, dropId, ...fields } = values;
  const data = {
    ...fields,
    slug,
    sizeNote: fields.sizeNote || null,
    conditionNotes: fields.conditionNotes || null,
    priceCents: Math.round(price * 100),
    dropId: dropId || null,
    publishedAt:
      values.status === "AVAILABLE" ? (existing?.publishedAt ?? new Date()) : existing?.publishedAt,
    soldAt: values.status === "SOLD" ? (existing?.soldAt ?? new Date()) : null,
  };

  const keepIds = new Set(keep.map((k) => k.id));
  const removed = existing?.images.filter((image) => !keepIds.has(image.id)) ?? [];
  const newImages = uploaded.map((img, i) => ({
    ...img,
    alt: `${values.title}, photo ${keep.length + i + 1}`,
    position: keep.length + i,
  }));

  const product = await db.$transaction(async (tx) => {
    const saved = existing
      ? await tx.product.update({
          where: { id: existing.id },
          data: { ...data, edits: { set: editIds.map((editId) => ({ id: editId })) } },
        })
      : await tx.product.create({
          data: { ...data, edits: { connect: editIds.map((editId) => ({ id: editId })) } },
        });

    if (removed.length) {
      await tx.productImage.deleteMany({ where: { id: { in: removed.map((r) => r.id) } } });
    }
    for (const [position, image] of keep.entries()) {
      await tx.productImage.updateMany({
        where: { id: image.id, productId: saved.id },
        data: { position, alt: image.alt },
      });
    }
    if (newImages.length) {
      await tx.productImage.createMany({
        data: newImages.map((image) => ({ ...image, productId: saved.id })),
      });
    }
    return saved;
  });

  await Promise.all(
    removed.map((image) =>
      storage()
        .delete(image.key)
        .catch(() => undefined),
    ),
  );

  // Newly listed: tell anyone waiting for something like it.
  if (product.status === "AVAILABLE" && existing?.status !== "AVAILABLE") {
    await notifySimilarItemSubscribers(product.id).catch((error) =>
      console.error("Similar-item alerts failed", error),
    );
  }

  revalidatePath("/admin/products");
  return {
    ok: true,
    message: existing ? "Product updated." : "Product created.",
    data: { id: product.id },
  };
}

/** Deletes a never-sold product, or archives one that has order history. */
export async function deleteProduct(productId: unknown): Promise<ActionResult> {
  if (!(await getAdmin())) return fail("You need to be an admin to do that.");
  const parsed = idSchema.safeParse(productId);
  if (!parsed.success) return fail("Unknown product.");

  const product = await db.product.findUnique({
    where: { id: parsed.data },
    include: { images: true, _count: { select: { orderItems: true } } },
  });
  if (!product) return fail("Unknown product.");

  if (product._count.orderItems > 0) {
    await db.product.update({ where: { id: product.id }, data: { status: "ARCHIVED" } });
    revalidatePath("/admin/products");
    return { ok: true, message: "This piece has order history, so it was archived instead." };
  }
  await db.product.delete({ where: { id: product.id } });
  await Promise.all(
    product.images.map((image) =>
      storage()
        .delete(image.key)
        .catch(() => undefined),
    ),
  );
  revalidatePath("/admin/products");
  return { ok: true, message: "Product deleted." };
}
