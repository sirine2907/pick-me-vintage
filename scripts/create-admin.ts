/**
 * Creates an admin account, or resets the password of an existing one.
 *
 *   npm run admin:create -- owner@example.com "a long password"
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { MIN_PASSWORD_LENGTH, hashPassword } from "../src/lib/password";

async function main() {
  const [emailArg, password] = process.argv.slice(2);
  const email = emailArg?.trim().toLowerCase();
  if (!email || !email.includes("@") || !password) {
    console.error('Usage: npm run admin:create -- email@example.com "password"');
    process.exit(1);
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    console.error(`The password needs at least ${MIN_PASSWORD_LENGTH} characters.`);
    process.exit(1);
  }

  const db = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
    }),
  });
  const passwordHash = await hashPassword(password);
  const user = await db.user.upsert({
    where: { email },
    create: { email, name: "Admin", role: "ADMIN", passwordHash, emailVerified: new Date() },
    update: { role: "ADMIN", passwordHash },
  });
  console.info(`Admin ready: ${user.email}`);
  await db.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
