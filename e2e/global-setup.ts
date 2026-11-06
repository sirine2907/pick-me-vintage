import { execSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { BASE_URL, e2eEnv } from "../playwright.config";
import { AS_ADMIN } from "./support";

export const AUTH_DIR = "e2e/.auth";

/**
 * Fresh, seeded database for every run, then a signed-in browser state for
 * the seeded admin, made by logging in through the real password form.
 */
export default async function globalSetup() {
  const env = { ...process.env, ...e2eEnv };
  execSync("npx prisma migrate deploy", { stdio: "inherit", env });
  execSync("npx tsx prisma/seed/index.ts", { stdio: "inherit", env });

  mkdirSync(AUTH_DIR, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ baseURL: BASE_URL });
  await page.goto("/signin/admin");
  await page.getByLabel("Email").fill("admin@pickmevintage.test");
  await page.getByLabel("Mot de passe").fill("demo-admin-password");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL((url) => url.pathname === "/admin");
  await page.context().storageState({ path: AS_ADMIN });
  await browser.close();
}
