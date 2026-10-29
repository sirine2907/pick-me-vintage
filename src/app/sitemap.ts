import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { visibleProductWhere } from "@/features/catalog/where";
import { db } from "@/lib/db";
import { absoluteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Built from live inventory at request time, so it never lists a piece
  // that has been unpublished.
  await connection();
  const now = new Date();
  const [products, edits] = await Promise.all([
    db.product.findMany({
      where: visibleProductWhere(now),
      select: { slug: true, updatedAt: true, status: true },
      orderBy: { publishedAt: "desc" },
      take: 5000,
    }),
    db.edit.findMany({ select: { slug: true } }),
  ]);

  return [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/shop"), changeFrequency: "hourly", priority: 0.9 },
    { url: absoluteUrl("/drops"), changeFrequency: "weekly", priority: 0.7 },
    { url: absoluteUrl("/sell"), changeFrequency: "monthly", priority: 0.5 },
    ...edits.map((edit) => ({
      url: absoluteUrl(`/shop?edit=${edit.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...products.map((p) => ({
      url: absoluteUrl(`/products/${p.slug}`),
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: p.status === "AVAILABLE" ? 0.8 : 0.3,
    })),
  ];
}
