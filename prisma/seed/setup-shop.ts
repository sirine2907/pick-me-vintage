/**
 * Prepares the REAL shop: creates the categories (or renames them if they
 * already exist). Safe to run as many times as you like, it never deletes
 * anything. Then create the owner's login with `npm run admin:create`.
 *
 *   npm run shop:setup
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import { categories } from "./data";

async function main() {
  const db = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
    }),
  });
  for (const [i, category] of categories.entries()) {
    await db.category.upsert({
      where: { slug: category.slug },
      create: { ...category, sortOrder: i },
      update: { name: category.name, sortOrder: i },
    });
  }
  console.info(`Categories ready: ${categories.map((c) => c.name).join(", ")}`);
  await db.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
