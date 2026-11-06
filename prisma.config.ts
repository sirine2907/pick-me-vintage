import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed/index.ts",
  },
  datasource: {
    // Read lazily so `prisma generate` works without a database (e.g. in CI or Docker builds).
    // Migrations need a direct connection: Neon's DATABASE_URL goes through a
    // connection pooler, so use the unpooled URL when there is one.
    url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "",
  },
});
