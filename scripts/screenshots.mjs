/**
 * Captures the README screenshots and demo GIF from a running, freshly seeded
 * app that uses the mock payment provider:
 *
 *   npm run db:seed
 *   npm run build
 *   PAYMENT_PROVIDER=mock ALLOW_MOCK_PAYMENTS=true npx next start -p 3100
 *   npm run screenshots
 *
 * Buying a piece sells it, so reseed before running this a second time.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import pg from "pg";
import sharp from "sharp";

const BASE_URL = process.env.SCREENSHOT_URL ?? "http://localhost:3100";
const OUT_DIR = "docs/screenshots";
const VIEWPORT = { width: 1440, height: 900 };

/** Signs a seeded user in by adding a session row, and returns its cookie. */
async function sessionCookie(db, email) {
  const value = randomUUID();
  const { rowCount } = await db.query(
    `INSERT INTO "Session" ("sessionToken", "userId", "expires", "updatedAt")
     SELECT $1, "id", now() + interval '1 day', now() FROM "User" WHERE "email" = $2`,
    [value, email],
  );
  if (rowCount !== 1) throw new Error(`${email} not found: run npm run db:seed first`);
  return {
    name: "authjs.session-token",
    value,
    domain: new URL(BASE_URL).hostname,
    path: "/",
    httpOnly: true,
    secure: false,
    sameSite: "Lax",
  };
}

/** Waits until streaming is done and the photos on screen have loaded. */
async function settled(page) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const ready = await page.evaluate(
      () =>
        document.readyState === "complete" &&
        !document.querySelector('[data-slot="skeleton"]') &&
        [...document.querySelectorAll("button")].every((el) =>
          Object.keys(el).some((key) => key.startsWith("__reactFiber$")),
        ) &&
        [...document.images]
          .filter((img) => img.getBoundingClientRect().top < window.innerHeight)
          .every((img) => img.complete),
    );
    if (ready) break;
    await page.waitForTimeout(200);
  }
  await page.waitForTimeout(500);
}

async function open(page, path) {
  await page.goto(BASE_URL + path);
  await settled(page);
}

function shot(page, name) {
  return page.screenshot({ path: `${OUT_DIR}/${name}.png` });
}

async function newPage(browser, options = {}) {
  const { cookie, ...contextOptions } = options;
  const context = await browser.newContext({
    viewport: VIEWPORT,
    colorScheme: "light",
    reducedMotion: "reduce",
    ...contextOptions,
  });
  if (cookie) await context.addCookies([cookie]);
  return context.newPage();
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });

  const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  const customerCookie = await sessionCookie(db, "customer@secondbloom.test");
  const adminCookie = await sessionCookie(db, "admin@secondbloom.test");
  await db.end();

  const browser = await chromium.launch();
  const frames = [];

  // Browsing as a guest.
  const guest = await newPage(browser);
  await open(guest, "/");
  await shot(guest, "home");
  await open(guest, "/shop");
  await shot(guest, "shop");
  await open(guest, "/drops");
  await shot(guest, "drops");

  // The purchase flow, which also becomes the demo GIF.
  const productPath = "/products/bias-cut-satin-slip-dress";
  const customer = await newPage(browser, { cookie: customerCookie });
  await open(customer, "/shop");
  frames.push(await customer.screenshot());
  await open(customer, productPath);
  frames.push(await shot(customer, "product"));
  await customer.getByRole("button", { name: "Add to bag", exact: true }).click();
  await customer.getByRole("link", { name: /In your bag/ }).waitFor();
  await settled(customer);
  frames.push(await customer.screenshot());

  // Another shopper looking at the same piece while it's held.
  await open(guest, productPath);
  await shot(guest, "reservation-held");

  await open(customer, "/cart");
  frames.push(await shot(customer, "bag"));
  await customer.getByTestId("checkout-button").click();
  await customer.waitForURL(/\/checkout\/mock\//);
  await settled(customer);
  frames.push(await shot(customer, "checkout"));
  await customer.getByTestId("mock-pay").click();
  await customer.waitForURL(/\/checkout\/success/);
  await settled(customer);
  frames.push(await shot(customer, "confirmation"));

  await open(customer, "/account");
  await shot(customer, "account");

  const admin = await newPage(browser, { cookie: adminCookie });
  await open(admin, "/admin");
  await shot(admin, "admin-dashboard");
  await open(admin, "/admin/products/new");
  await shot(admin, "admin-new-product");

  const dark = await newPage(browser, { colorScheme: "dark" });
  await open(dark, "/");
  await shot(dark, "home-dark");

  const phone = await newPage(browser, {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  await open(phone, "/products/cashmere-crewneck-in-oatmeal");
  await shot(phone, "mobile-product");

  await browser.close();

  const resized = await Promise.all(
    frames.map((frame) => sharp(frame).resize({ width: 960 }).png().toBuffer()),
  );
  await sharp(resized, { join: { animated: true } })
    .gif({ delay: resized.map(() => 1800), effort: 10 })
    .toFile("docs/demo.gif");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
