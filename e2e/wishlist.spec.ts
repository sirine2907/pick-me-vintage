import { expect, test } from "@playwright/test";
import { AS_CUSTOMER, open } from "./support";

const TITLE = "Mohair cardigan in dusty rose";
const PATH = "/products/mohair-cardigan-in-dusty-rose";

test("a guest is sent to sign in, and back to the piece afterwards", async ({ page }) => {
  await open(page, PATH);
  await page.getByRole("button", { name: `Save ${TITLE} to wishlist` }).click();

  await page.waitForURL(/\/signin/);
  expect(new URL(page.url()).searchParams.get("callbackUrl")).toBe(PATH);
});

test.describe("signed in", () => {
  test.use({ storageState: AS_CUSTOMER });

  test("saves a piece and removes it again from the wishlist page", async ({ page }) => {
    await open(page, PATH);
    const save = page.getByRole("button", { name: `Save ${TITLE} to wishlist` });
    await expect(save).toHaveAttribute("aria-pressed", "false");
    await save.click();
    const remove = page.getByRole("button", { name: `Remove ${TITLE} from wishlist` });
    await expect(remove).toHaveAttribute("aria-pressed", "true");
    // The heart flips optimistically; the toast means the save has finished.
    await expect(page.getByText("Saved to your wishlist")).toBeVisible();

    // Still saved after a full reload, so it reached the database.
    await open(page, PATH);
    await expect(remove).toBeVisible();

    await open(page, "/account/wishlist");
    const card = page.getByTestId("product-card").filter({ hasText: TITLE });
    await expect(card).toBeVisible();

    await card.getByRole("button", { name: `Remove ${TITLE} from wishlist` }).click();
    await expect(card).toBeHidden();

    await open(page, "/account/wishlist");
    await expect(card).toBeHidden();
    await open(page, PATH);
    await expect(save).toHaveAttribute("aria-pressed", "false");
  });

  test("shows the pieces seeded on the customer's wishlist", async ({ page }) => {
    await open(page, "/account/wishlist");
    await expect(
      page.getByTestId("product-card").filter({ hasText: "Faded high-rise flare jeans" }),
    ).toBeVisible();
  });
});
