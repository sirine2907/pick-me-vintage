import "server-only";
import { NoticeEmail } from "@/emails/notice-email";
import { ERA_LABELS } from "@/features/catalog/constants";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { absoluteUrl } from "@/lib/site";

/**
 * When a piece is published, email everyone whose "notify me about similar
 * items" alert matches: same category, and the same size or era as the sold
 * piece they missed. Each subscriber hears from us at most once a day.
 */
export async function notifySimilarItemSubscribers(productId: string): Promise<number> {
  const product = await db.product.findUnique({ where: { id: productId } });
  if (!product || product.status !== "AVAILABLE") return 0;

  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const alerts = await db.stockAlert.findMany({
    where: {
      productId: { not: product.id },
      product: {
        categoryId: product.categoryId,
        OR: [{ size: product.size }, { era: product.era }],
      },
      OR: [{ lastNotifiedAt: null }, { lastNotifiedAt: { lt: dayAgo } }],
    },
    distinct: ["email"],
  });

  for (const alert of alerts) {
    await sendEmail({
      to: alert.email,
      subject: "Une pièce pour vous vient d'arriver",
      react: NoticeEmail({
        preview: `${product.title} is on the rail`,
        heading: "Vous nous aviez demandé de guetter.",
        body: `${product.title} (${product.brand}, ${ERA_LABELS[product.era]}, taille ${product.size}) vient d'arriver. C'est une pièce unique, ne tardez pas.`,
        ctaLabel: "Voir la pièce",
        ctaUrl: absoluteUrl(`/products/${product.slug}`),
      }),
    });
  }
  if (alerts.length) {
    await db.stockAlert.updateMany({
      where: { email: { in: alerts.map((a) => a.email) } },
      data: { lastNotifiedAt: new Date() },
    });
  }
  return alerts.length;
}
