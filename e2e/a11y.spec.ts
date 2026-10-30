import AxeBuilder from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";
import { AS_ADMIN, AS_CUSTOMER, addToBag, open, settled } from "./support";

const PUBLIC_PAGES = [
  ["home", "/"],
  ["shop", "/shop"],
  ["product", "/products/bias-cut-satin-slip-dress"],
  ["sold product", "/products/black-straight-leg-501s"],
  ["empty bag", "/cart"],
  ["drops", "/drops"],
  ["sell to us", "/sell"],
  ["sign in", "/signin"],
  ["not found", "/products/this-piece-does-not-exist"],
] as const;

const CUSTOMER_PAGES = [
  ["account", "/account"],
  ["wishlist", "/account/wishlist"],
  ["addresses", "/account/addresses"],
  ["sell requests", "/account/sell-requests"],
] as const;

const ADMIN_PAGES = [
  ["dashboard", "/admin"],
  ["products", "/admin/products"],
  ["new product", "/admin/products/new"],
  ["orders", "/admin/orders"],
  ["drops", "/admin/drops"],
  ["sell requests", "/admin/sell-requests"],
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

    test("public: bag with a piece, then the test checkout", async ({ page }) => {
      await open(
        page,
        colorScheme === "light"
          ? "/products/pleated-wool-trousers-in-charcoal"
          : "/products/cream-corduroy-wide-leg-trousers",
      );
      await addToBag(page);

      await open(page, "/cart");
      await expectNoViolations(page);

      await page.getByTestId("checkout-button").click();
      await page.waitForURL(/\/checkout\/mock\//);
      await settled(page);
      // A client-side redirect updates the title a moment after the URL.
      await expect(page).toHaveTitle(/Test checkout/);
      await expectNoViolations(page);
    });

    test.describe("customer", () => {
      test.use({ storageState: AS_CUSTOMER });

      for (const [name, path] of CUSTOMER_PAGES) {
        test(`customer: ${name}`, async ({ page }) => {
          await open(page, path);
          await expectNoViolations(page);
        });
      }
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
