import AxeBuilder from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";
import { AS_ADMIN, addToBag, open, settled } from "./support";

const PUBLIC_PAGES = [
  ["home", "/"],
  ["shop", "/shop"],
  ["product", "/products/robe-nuisette-en-satin-coupee-en-biais"],
  ["sold product", "/products/501-droit-noir"],
  ["empty bag", "/cart"],
  ["drops", "/drops"],
  ["sell to us", "/sell"],
  ["track an order", "/track"],
  ["shop login", "/signin/admin"],
  ["not found", "/products/this-piece-does-not-exist"],
] as const;

const ADMIN_PAGES = [
  ["dashboard", "/admin"],
  ["products", "/admin/products"],
  ["new product", "/admin/products/new"],
  ["orders", "/admin/orders"],
  ["drops", "/admin/drops"],
  ["sell requests", "/admin/sell-requests"],
  ["password", "/admin/settings"],
] as const;

/** Fails with a short list of rule, impact and elements, not axe's full dump. */
async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const summary = violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    elements: v.nodes.map((node) => node.target.join(" ")),
  }));
  expect(summary).toEqual([]);
}

// Entrance animations would otherwise be measured halfway through a fade.
test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`${colorScheme} theme`, () => {
    test.use({ colorScheme });

    for (const [name, path] of PUBLIC_PAGES) {
      test(`public: ${name}`, async ({ page }) => {
        await open(page, path);
        await expectNoViolations(page);
      });
    }

    test("public: bag with a piece, then the delivery form", async ({ page }) => {
      await open(
        page,
        colorScheme === "light"
          ? "/products/pantalon-a-pinces-en-laine-anthracite"
          : "/products/pantalon-large-en-velours-creme",
      );
      await addToBag(page);

      await open(page, "/cart");
      await expectNoViolations(page);

      await page.getByTestId("checkout-button").click();
      await page.waitForURL(/\/checkout$/);
      await settled(page);
      // A client-side redirect updates the title a moment after the URL.
      await expect(page).toHaveTitle(/^Commande/);
      await expectNoViolations(page);
    });

    test.describe("admin", () => {
      test.use({ storageState: AS_ADMIN });

      for (const [name, path] of ADMIN_PAGES) {
        test(`admin: ${name}`, async ({ page }) => {
          await open(page, path);
          await expectNoViolations(page);
        });
      }
    });
  });
}
