import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import { LocalStorage } from "../../src/lib/storage/local";
import { S3Storage } from "../../src/lib/storage/s3";
import { categories, drops, edits, products } from "./data";
import { generateProductImages } from "./placeholders";

/**
 * Seeds a realistic shop: categories, edits, three drops, ~44 one-of-a-kind
 * products with generated placeholder photos, an admin, a test customer and
 * some order history for the dashboard.
 *
 *   npm run db:seed              wipe and reseed
 *   npm run db:seed -- --if-empty  only seed an empty database (Docker)
 */

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
const storage = process.env.STORAGE_DRIVER === "s3" ? S3Storage.fromEnv() : LocalStorage.fromEnv();

export const ADMIN_EMAIL = "admin@secondbloom.test";
export const CUSTOMER_EMAIL = "customer@secondbloom.test";

const DAY = 24 * 60 * 60 * 1000;

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[''']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function wipe() {
  // Order matters: children before parents.
  await db.$transaction([
    db.reservation.deleteMany(),
    db.orderItem.deleteMany(),
    db.order.deleteMany(),
    db.cart.deleteMany(),
    db.wishlistItem.deleteMany(),
    db.stockAlert.deleteMany(),
    db.dropReminder.deleteMany(),
    db.sellRequestPhoto.deleteMany(),
    db.sellRequest.deleteMany(),
    db.productImage.deleteMany(),
    db.product.deleteMany(),
    db.edit.deleteMany(),
    db.drop.deleteMany(),
    db.category.deleteMany(),
    db.address.deleteMany(),
    db.session.deleteMany(),
    db.account.deleteMany(),
    db.verificationToken.deleteMany(),
    db.user.deleteMany(),
    db.newsletterSubscriber.deleteMany(),
    db.webhookEvent.deleteMany(),
    db.rateLimit.deleteMany(),
  ]);
}

async function main() {
  if (process.argv.includes("--if-empty") && (await db.product.count()) > 0) {
    console.info("Database already has products; skipping seed.");
    return;
  }

  const now = new Date();
  console.info("Wiping existing data…");
  await wipe();

  const categoryIds = new Map<string, string>();
  for (const [i, c] of categories.entries()) {
    const row = await db.category.create({ data: { ...c, sortOrder: i } });
    categoryIds.set(c.slug, row.id);
  }

  const editIds = new Map<string, string>();
  for (const [i, e] of edits.entries()) {
    const row = await db.edit.create({ data: { ...e, sortOrder: i } });
    editIds.set(e.slug, row.id);
  }

  const dropIds = new Map<string, string>();
  for (const d of drops(now)) {
    const row = await db.drop.create({ data: d });
    dropIds.set(d.slug, row.id);
  }

  console.info(`Generating ${products.length} products with placeholder photos…`);
  const created: { id: string; title: string; priceCents: number; sold: boolean; key: string }[] =
    [];
  for (const p of products) {
    const slug = slugify(p.title);
    const images = await generateProductImages(slug, p.category, p.color);
    const keys = images.map((_, i) => `products/seed/${slug}-${i + 1}.webp`);
    await Promise.all(images.map((img, i) => storage.put(keys[i], img.buffer, "image/webp")));

    const publishedAt = new Date(now.getTime() - p.daysAgo * DAY - created.length * 60_000);
    const sold = p.status === "SOLD";
    const product = await db.product.create({
      data: {
        slug,
        title: p.title,
        description: p.description,
        brand: p.brand,
        categoryId: categoryIds.get(p.category)!,
        size: p.size,
        sizeNote: p.sizeNote,
        color: p.color,
        era: p.era,
        fabric: p.fabric,
        condition: p.condition,
        conditionNotes: p.conditionNotes,
        measurements: p.measurements.map(([label, cm]) => ({ label, cm })),
        priceCents: p.price * 100,
        status: sold ? "SOLD" : "AVAILABLE",
        soldAt: sold ? new Date(now.getTime() - Math.max(1, p.daysAgo - 3) * DAY) : null,
        publishedAt,
        dropId: p.drop ? dropIds.get(p.drop) : null,
        edits: { connect: (p.edits ?? []).map((slug) => ({ id: editIds.get(slug)! })) },
        images: {
          create: images.map((img, i) => ({
            key: keys[i],
            alt: [
              `${p.title}, front view`,
              `Close-up of the ${p.fabric.toLowerCase()} on the ${p.title.toLowerCase()}`,
              `${p.title} laid flat`,
            ][i],
            width: img.width,
            height: img.height,
            blurDataUrl: img.blurDataUrl,
            position: i,
          })),
        },
      },
    });
    created.push({ id: product.id, title: p.title, priceCents: p.price * 100, sold, key: keys[0] });
    process.stdout.write(".");
  }
  console.info("");

  console.info("Creating users…");
  await db.user.create({
    data: { email: ADMIN_EMAIL, name: "Margot (Admin)", role: "ADMIN", emailVerified: now },
  });
  const customer = await db.user.create({
    data: {
      email: CUSTOMER_EMAIL,
      name: "Juniper Hale",
      emailVerified: now,
      addresses: {
        create: [
          {
            name: "Juniper Hale",
            line1: "42 Larkspur Lane",
            line2: "Apt 3B",
            city: "Portland",
            region: "OR",
            postalCode: "97209",
            country: "US",
            isDefault: true,
          },
          {
            name: "Juniper Hale (work)",
            line1: "800 Market Street",
            city: "Portland",
            region: "OR",
            postalCode: "97205",
            country: "US",
          },
        ],
      },
    },
  });

  const available = created.filter((p) => !p.sold);
  await db.wishlistItem.createMany({
    data: [available[0], available[5], available[9], available[14]].map((p) => ({
      userId: customer.id,
      productId: p.id,
    })),
  });

  console.info("Creating order history…");
  const soldItems = created.filter((p) => p.sold);
  const buyers = [
    CUSTOMER_EMAIL,
    "ines@example.com",
    "mae@example.com",
    "olive@example.com",
    "rosa@example.com",
  ];
  // One order per sold piece, spread over the past month for the dashboard chart.
  for (const [i, item] of soldItems.entries()) {
    const paidAt = new Date(now.getTime() - (i * 5 + 2) * DAY);
    const shipping = item.priceCents >= 15000 ? 0 : 695;
    const email = buyers[i % buyers.length];
    await db.order.create({
      data: {
        number: `SB-${(100231 + i).toString(36).toUpperCase()}`,
        email,
        userId: email === CUSTOMER_EMAIL ? customer.id : null,
        status: i < 2 ? "PAID" : "SHIPPED",
        subtotalCents: item.priceCents,
        shippingCents: shipping,
        totalCents: item.priceCents + shipping,
        paymentProvider: "mock",
        checkoutSessionId: `seed_session_${i}`,
        paymentIntentId: `seed_pi_${i}`,
        paidAt,
        createdAt: paidAt,
        emailSentAt: paidAt,
        shippingAddress: {
          name: email === CUSTOMER_EMAIL ? "Juniper Hale" : "Seed Customer",
          line1: "42 Larkspur Lane",
          city: "Portland",
          region: "OR",
          postalCode: "97209",
          country: "US",
        },
        items: {
          create: [
            {
              productId: item.id,
              title: item.title,
              priceCents: item.priceCents,
              imageKey: item.key,
            },
          ],
        },
      },
    });
  }

  console.info("Creating sell requests, alerts and subscribers…");
  const [sellPhoto] = await generateProductImages("sell-request-demo", "knitwear", "green");
  await storage.put("sell-requests/seed/demo-1.webp", sellPhoto.buffer, "image/webp");
  await db.sellRequest.create({
    data: {
      userId: customer.id,
      title: "Hand-knit Aran jumper",
      brand: "Unbranded",
      category: "Knitwear",
      size: "M",
      era: "EIGHTIES",
      condition: "VERY_GOOD",
      description:
        "My mum knit this in the 80s. Thick cream wool, cable pattern, one tiny darn at the cuff.",
      askingPriceCents: 6000,
      status: "REVIEWING",
      photos: { create: [{ key: "sell-requests/seed/demo-1.webp", width: 960, height: 1200 }] },
    },
  });
  await db.sellRequest.create({
    data: {
      userId: customer.id,
      title: "Levi's 550 relaxed jeans",
      brand: "Levi's",
      category: "Denim & Trousers",
      size: "S",
      era: "NINETIES",
      condition: "GOOD",
      description: "Light wash, high waist. Some fraying at the hems.",
      status: "SUBMITTED",
    },
  });

  await db.stockAlert.create({
    data: { email: CUSTOMER_EMAIL, userId: customer.id, productId: soldItems[0].id },
  });
  await db.dropReminder.create({
    data: { email: CUSTOMER_EMAIL, userId: customer.id, dropId: dropIds.get("velvet-hour")! },
  });
  await db.newsletterSubscriber.createMany({
    data: ["ines@example.com", "mae@example.com", CUSTOMER_EMAIL].map((email) => ({ email })),
  });

  console.info(
    `Done: ${created.length} products, ${soldItems.length} orders. Admin: ${ADMIN_EMAIL}, customer: ${CUSTOMER_EMAIL}`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
