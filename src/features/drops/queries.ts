import "server-only";
// Inventory is live (reservations expire, pieces sell), so every query here
// calls `connection()` to opt out of prerendering and read at request time.
import { connection } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/storage";

export type DropStatus = "live" | "upcoming" | "ended";

export function dropStatus(
  drop: { startsAt: Date; endsAt: Date | null },
  now = new Date(),
): DropStatus {
  if (drop.startsAt > now) return "upcoming";
  if (drop.endsAt && drop.endsAt <= now) return "ended";
  return "live";
}

const previewInclude = {
  _count: { select: { products: true } },
  products: {
    where: { status: { in: ["AVAILABLE", "SOLD"] } },
    orderBy: { publishedAt: "desc" },
    take: 3,
    include: { images: { orderBy: { position: "asc" }, take: 1 } },
  },
} satisfies Prisma.DropInclude;

function withPreview<
  T extends {
    products: {
      title: string;
      images: { key: string; alt: string; blurDataUrl: string | null }[];
    }[];
  },
>(drop: T) {
  return {
    ...drop,
    previews: drop.products.flatMap((p) =>
      p.images.map((img) => ({
        url: mediaUrl(img.key),
        alt: img.alt,
        blurDataUrl: img.blurDataUrl,
      })),
    ),
  };
}

/** The drop for the home page hero: the featured live drop, else the next one. */
export async function getHeroDrop() {
  await connection();
  const now = new Date();
  const drop =
    (await db.drop.findFirst({
      where: {
        featured: true,
        startsAt: { lte: now },
        OR: [{ endsAt: null }, { endsAt: { gt: now } }],
      },
      include: previewInclude,
    })) ??
    (await db.drop.findFirst({
      where: { startsAt: { gt: now } },
      orderBy: { startsAt: "asc" },
      include: previewInclude,
    }));
  return drop ? withPreview(drop) : null;
}

export async function getDropsCalendar() {
  await connection();
  const now = new Date();
  const drops = await db.drop.findMany({
    where: { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
    orderBy: { startsAt: "asc" },
    include: previewInclude,
  });
  return drops.map((drop) => ({ ...withPreview(drop), status: dropStatus(drop, now) }));
}
