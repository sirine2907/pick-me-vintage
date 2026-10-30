import { type Page, expect } from "@playwright/test";
import { Pool } from "pg";
import { e2eEnv } from "../playwright.config";

/** Signed-in browser states written by global-setup.ts. */
export const AS_ADMIN = "e2e/.auth/admin.json";
export const AS_CUSTOMER = "e2e/.auth/customer.json";

/** Direct database access, for arranging states the UI can't reach quickly. */
export function connectDb() {
  return new Pool({ connectionString: e2eEnv.DATABASE_URL });
}

/**
 * Waits until the page is usable: a click on a server-rendered button does
 * nothing until React is attached. Streaming is done once no skeleton is left,
 * and React has hydrated a control once it has added its own key to the element.
 * (networkidle isn't reliable here, background prefetches can keep it from firing.)
 */
export async function settled(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        // Hidden inputs are skipped: React never hydrates the ones it adds for form actions.
        const controls = [
          ...document.querySelectorAll(
            "a, button, form, input:not([type=hidden]), select, textarea",
          ),
        ];
        return (
          document.readyState === "complete" &&
          !document.querySelector('[data-slot="skeleton"]') &&
          controls.every((el) => Object.keys(el).some((key) => key.startsWith("__reactFiber$")))
        );
      }),
    )
    .toBe(true);
}

export async function open(page: Page, path: string) {
  await page.goto(path);
  await settled(page);
}

/** Adds the piece on the current product page to the bag. */
export async function addToBag(page: Page) {
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await page.getByRole("link", { name: /In your bag/ }).waitFor();
}
