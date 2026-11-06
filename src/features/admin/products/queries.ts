import "server-only";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/storage";
import type { ProductFormInput } from "./schema";

export async function getProductFormOptions() {
  const [categories, drops, edits] = await Promise.all([
    db.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    db.drop.findMany({ orderBy: { startsAt: "desc" }, select: { id: true, title: true } }),
    db.edit.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, title: true } }),
  ]);
  return {
    categories,
    drops: drops.map((d) => ({ id: d.id, name: d.title })),
    edits: edits.map((e) => ({ id: e.id, name: e.title })),
  };
}

export async function getProductForEdit(id: string) {
  const product = await db.product.findUnique({
    where: { id },
    include: { images: { orderBy: { position: "asc" } }, edits: { select: { id: true } } },
  });
  if (!product) return null;
  const values: ProductFormInput = {
    title: product.title,
    slug: product.slug,
    description: product.description,
    brand: product.brand,
    categoryId: product.categoryId,
    size: product.size as ProductFormInput["size"],
    sizeNote: product.sizeNote ?? "",
    color: product.color as ProductFormInput["color"],
    era: product.era,
    fabric: product.fabric,
    condition: product.condition,
    conditionNotes: product.conditionNotes ?? "",
    price: product.priceMillimes / 1000,
    status: product.status,
    dropId: product.dropId ?? "",
    editIds: product.edits.map((e) => e.id),
    measurements: (product.measurements as { label: string; cm: number }[]) ?? [],
  };
  return {
    product,
    values,
    images: product.images.map((image) => ({
      id: image.id,
      url: mediaUrl(image.key),
      alt: image.alt,
    })),
  };
}

export const emptyProductValues: ProductFormInput = {
  title: "",
  slug: "",
  description: "",
  brand: "",
  categoryId: "",
  size: "" as ProductFormInput["size"],
  sizeNote: "",
  color: "" as ProductFormInput["color"],
  era: "" as ProductFormInput["era"],
  fabric: "",
  condition: "" as ProductFormInput["condition"],
  conditionNotes: "",
  price: "" as unknown as number,
  status: "AVAILABLE",
  dropId: "",
  editIds: [],
  measurements: [],
};
