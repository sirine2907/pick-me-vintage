import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { Client } from "pg";
import { BASE_URL, e2eEnv } from "../playwright.config";

export const AUTH_DIR = "e2e/.auth";

/**
 * Fresh, seeded database for every run, plus signed-in browser states for the
 * seeded admin and customer. Sessions are inserted straight into the
 * database (Auth.js database strategy), so no test-only login code exists in
 * the app itself. Uses plain `pg` because Playwright's loader can't import the
 * generated Prisma client (it relies on `import.meta`).
 */
export default async function globalSetup() {
  const env = { ...process.env, ...e2eEnv };
  execSync("npx prisma migrate deploy", { stdio: "inherit", env });
  execSync("npx tsx prisma/seed/index.ts", { stdio: "inherit", env });

  const db = new Client({ connectionString: e2eEnv.DATABASE_URL });
  await db.connect();
  mkdirSync(AUTH_DIR, { recursive: true });
  for (const [name, email] of [
    ["admin", "admin@secondbloom.test"],
    ["customer", "customer@secondbloom.test"],
  ] as const) {
    const sessionToken = crypto.randomUUID();
    const { rowCount } = await db.query(
      `INSERT INTO "Session" ("sessionToken", "userId", "expires", "updatedAt")
       SELECT $1, "id", $2, now() FROM "User" WHERE "email" = $3`,
      [sessionToken, new Date(Date.now() + 24 * 60 * 60 * 1000), email],
    );
    if (rowCount !== 1) throw new Error(`Seeded user ${email} not found`);
    writeFileSync(
      `${AUTH_DIR}/${name}.json`,
      JSON.stringify({
        cookies: [
          {
            name: "authjs.session-token",
            value: sessionToken,
            domain: new URL(BASE_URL).hostname,
            path: "/",
            expires: Math.floor(Date.now() / 1000) + 24 * 60 * 60,
            httpOnly: true,
            secure: false,
            sameSite: "Lax",
          },
        ],
        origins: [],
      }),
    );
  }
  await db.end();
}
