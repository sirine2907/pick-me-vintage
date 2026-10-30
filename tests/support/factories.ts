import { db } from "@/lib/db";

let counter = 0;

/** Empties every table touched by the tests (children before parents). */
export async function resetDatabase() {
  await db.$executeRawUnsafe(`
    TRUNCATE TABLE "Reservation", "OrderItem", "Order", "Cart", "WishlistItem", "StockAlert",
      "DropReminder", "SellRequestPhoto", "SellRequest", "ProductImage", "_EditToProduct",
      "Product", "Edit", "Drop", "Category", "Address", "Session", "Account", "User",
      "WebhookEvent", "RateLimit" RESTART IDENTITY CASCADE
  `);
}

export async function createCategory() {
  const n = ++counter;
  return db.category.create({ data: { slug: `cat-${n}`, name: `Category ${n}` } });
}

export async function createProduct(
  overrides: Partial<Parameters<typeof db.product.create>[0]["data"]> = {},
) {
  // Capture the number before any await so parallel calls never collide.
  const n = ++counter;
  const category = await createCategory();
  return db.product.create({
    data: {
      slug: `piece-${n}`,
      title: `Test piece ${n}`,
      description: "A lovely test piece with plenty of character.",
      brand: "Unbranded",
      categoryId: category.id,
      size: "M",
      color: "cream",
      era: "SEVENTIES",
      fabric: "Cotton",
      condition: "EXCELLENT",
      measurements: [{ label: "Length", cm: 60 }],
      priceCents: 4500,
      status: "AVAILABLE",
      publishedAt: new Date(),
      ...overrides,
    } as Parameters<typeof db.product.create>[0]["data"],
  });
}

export async function createCart() {
  return db.cart.create({ data: { id: crypto.randomUUID() } });
}
