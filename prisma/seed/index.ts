import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import { slugify } from "../../src/features/admin/products/schema";
import { hashPassword } from "../../src/lib/password";
import { LocalStorage } from "../../src/lib/storage/local";
import { S3Storage } from "../../src/lib/storage/s3";
import { categories, drops, edits, products } from "./data";
import { generateProductImages } from "./placeholders";

/**
 * DEMO DATA for development, screenshots and tests: categories, edits, three
 * drops, ~44 one-of-a-kind products with generated placeholder photos, an
 * admin, a test customer and some order history for the dashboard.
 * Never run this against the real shop: it wipes everything first.
 * (The real shop is set up with `npm run shop:setup` instead.)
 *
 *   npm run db:seed              wipe and reseed
 *   npm run db:seed -- --if-empty  only seed an empty database
 */

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
const storage = process.env.STORAGE_DRIVER === "s3" ? S3Storage.fromEnv() : LocalStorage.fromEnv();

export const ADMIN_EMAIL = "admin@pickmevintage.test";
/** Development only, never used on the real shop. */
export const ADMIN_PASSWORD = "demo-admin-password";
export const CUSTOMER_EMAIL = "client@pickmevintage.test";

const DAY = 24 * 60 * 60 * 1000;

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
  const created: {
    id: string;
    title: string;
    priceMillimes: number;
    sold: boolean;
    key: string;
  }[] = [];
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
        priceMillimes: p.price * 1000,
        status: sold ? "SOLD" : "AVAILABLE",
        soldAt: sold ? new Date(now.getTime() - Math.max(1, p.daysAgo - 3) * DAY) : null,
        publishedAt,
        dropId: p.drop ? dropIds.get(p.drop) : null,
        edits: { connect: (p.edits ?? []).map((slug) => ({ id: editIds.get(slug)! })) },
        images: {
          create: images.map((img, i) => ({
            key: keys[i],
            alt: [
              `${p.title}, vue de face`,
              `Gros plan sur la matière : ${p.fabric.toLowerCase()}`,
              `${p.title}, à plat`,
            ][i],
            width: img.width,
            height: img.height,
            blurDataUrl: img.blurDataUrl,
            position: i,
          })),
        },
      },
    });
    created.push({
      id: product.id,
      title: p.title,
      priceMillimes: p.price * 1000,
      sold,
      key: keys[0],
    });
    process.stdout.write(".");
  }
  console.info("");

  console.info("Creating users…");
  await db.user.create({
    data: {
      email: ADMIN_EMAIL,
      name: "Admin démo",
      role: "ADMIN",
      emailVerified: now,
      passwordHash: await hashPassword(ADMIN_PASSWORD),
    },
  });
  const customer = await db.user.create({
    data: {
      email: CUSTOMER_EMAIL,
      name: "Yasmine Ben Salah",
      emailVerified: now,
      addresses: {
        create: [
          {
            name: "Yasmine Ben Salah",
            phone: "22123456",
            governorate: "Tunis",
            city: "La Marsa",
            line1: "12 rue Habib Thameur",
            line2: "Immeuble Les Jasmins, 2e étage",
            postalCode: "2070",
            isDefault: true,
          },
          {
            name: "Yasmine Ben Salah (bureau)",
            phone: "22123456",
            governorate: "Ariana",
            city: "Ariana Ville",
            line1: "5 avenue de l'Environnement",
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
    { name: "Yasmine Ben Salah", phone: "22123456", governorate: "Tunis", city: "La Marsa" },
    { name: "Ines Trabelsi", phone: "98765432", governorate: "Sfax", city: "Sfax Ville" },
    { name: "Mariem Gharbi", phone: "55443322", governorate: "Sousse", city: "Hammam Sousse" },
    { name: "Sarra Jaziri", phone: "29887766", governorate: "Nabeul", city: "Hammamet" },
    { name: "Rania Mejri", phone: "50112233", governorate: "Bizerte", city: "Bizerte Nord" },
  ];
  // Statuses for the seeded orders, newest first: some still to handle, the
  // rest delivered (cash collected) and spread over the month for the chart.
  const statuses = [
    "PLACED",
    "CONFIRMED",
    "SHIPPED",
    "DELIVERED",
    "DELIVERED",
    "DELIVERED",
    "DELIVERED",
  ] as const;
  for (const [i, item] of soldItems.entries()) {
    const createdAt = new Date(now.getTime() - (i * 5 + 2) * DAY);
    const shipping = item.priceMillimes >= 200000 ? 0 : 8000;
    const buyer = buyers[i % buyers.length];
    const status = statuses[Math.min(i, statuses.length - 1)];
    const later = (days: number) => new Date(createdAt.getTime() + days * DAY);
    await db.order.create({
      data: {
        number: `PMV-${(100231 + i).toString(36).toUpperCase()}`,
        customerName: buyer.name,
        phone: buyer.phone,
        email: i === 0 ? CUSTOMER_EMAIL : null,
        userId: i === 0 ? customer.id : null,
        status,
        subtotalMillimes: item.priceMillimes,
        shippingMillimes: shipping,
        totalMillimes: item.priceMillimes + shipping,
        confirmedAt: status !== "PLACED" ? later(0.2) : null,
        shippedAt: status === "SHIPPED" || status === "DELIVERED" ? later(1) : null,
        deliveredAt: status === "DELIVERED" ? later(2) : null,
        createdAt,
        note: i === 0 ? "Appelez-moi après 18h svp" : null,
        shippingAddress: {
          name: buyer.name,
          phone: buyer.phone,
          governorate: buyer.governorate,
          city: buyer.city,
          line1: "12 rue Habib Thameur",
        },
        items: {
          create: [
            {
              productId: item.id,
              title: item.title,
              priceMillimes: item.priceMillimes,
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
      contactName: "Yasmine Ben Salah",
      phone: "22123456",
      title: "Pull irlandais tricoté main",
      brand: "Sans marque",
      category: "Mailles",
      size: "M",
      era: "EIGHTIES",
      condition: "VERY_GOOD",
      description:
        "Tricoté par ma mère dans les années 80. Grosse laine crème, torsades, une toute petite reprise au poignet.",
      askingPriceMillimes: 60000,
      status: "REVIEWING",
      photos: { create: [{ key: "sell-requests/seed/demo-1.webp", width: 960, height: 1200 }] },
    },
  });
  await db.sellRequest.create({
    data: {
      contactName: "Amel Hamdi",
      phone: "97000111",
      title: "Jean Levi's 550 relax",
      brand: "Levi's",
      category: "Jeans & pantalons",
      size: "S",
      era: "NINETIES",
      condition: "GOOD",
      description: "Délavage clair, taille haute. Un peu effiloché aux ourlets.",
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
    data: ["ines@example.com", "mariem@example.com", CUSTOMER_EMAIL].map((email) => ({ email })),
  });

  console.info(
    `Done: ${created.length} products, ${soldItems.length} orders. Admin: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}, customer: ${CUSTOMER_EMAIL}`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
