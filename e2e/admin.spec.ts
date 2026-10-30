import { type Page, expect, test } from "@playwright/test";
import sharp from "sharp";
import { AS_ADMIN, AS_CUSTOMER, addToBag, open } from "./support";

const photo = () =>
  sharp({ create: { width: 800, height: 1000, channels: 3, background: "#a65e3a" } })
    .png()
    .toBuffer();

async function fillProductForm(page: Page, title: string) {
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel("Brand", { exact: true }).fill("Unbranded");
  await page.getByLabel("Category", { exact: true }).selectOption({ label: "Knitwear" });
  await page
    .getByLabel("Description", { exact: true })
    .fill("A hand-finished waistcoat with horn buttons and a soft, worn-in feel.");
  await page.getByLabel("Size", { exact: true }).selectOption("M");
  await page.getByLabel("Era", { exact: true }).selectOption("SEVENTIES");
  await page.getByLabel("Colour", { exact: true }).selectOption("cream");
  await page.getByLabel("Fabric", { exact: true }).fill("100% linen");
  await page.getByLabel("Condition grade", { exact: true }).selectOption("EXCELLENT");
  await page.getByLabel("Price (USD)", { exact: true }).fill("72");

  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByLabel("Measurement 1 name").fill("Pit to pit");
  await page.getByLabel("Measurement 1 in centimetres").fill("48");
}

test.describe("as admin", () => {
  test.use({ storageState: AS_ADMIN });

  test("creates a product that shoppers can see and buy", async ({ page, browser }) => {
    // Timestamped so a retried run doesn't end up on a "-2" slug.
    const title = `Linen waistcoat ${Date.now()}`;
    const slug = title.toLowerCase().replace(/ /g, "-");

    await open(page, "/admin/products/new");
    await fillProductForm(page, title);
    await page.getByTestId("product-images").setInputFiles({
      name: "waistcoat.png",
      mimeType: "image/png",
      buffer: await photo(),
    });
    await expect(page.getByAltText("New photo 1")).toBeVisible();
    await page.getByRole("button", { name: "Create product" }).click();

    await page.waitForURL(/\/admin\/products$/);
    const row = page.getByRole("row").filter({ hasText: title });
    await expect(row).toContainText("Knitwear");
    await expect(row).toContainText("Available");
    await expect(row).toContainText("$72");

    // A shopper without the admin session sees the new listing.
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const shopper = await context.newPage();
    await open(shopper, `/products/${slug}`);
    await expect(shopper.getByRole("heading", { name: title, level: 1 })).toBeVisible();
    await expect(shopper.getByText("Pit to pit")).toBeVisible();

    // The uploaded photo really was processed and is being served.
    const image = shopper.getByRole("img", { name: `${title}, photo 1` }).first();
    await expect(image).toBeVisible();
    await expect
      .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);

    await addToBag(shopper);
    await context.close();
  });

  test("won't save a product with missing details or no photo", async ({ page }) => {
    await open(page, "/admin/products/new");
    await page.getByRole("button", { name: "Create product" }).click();

    await expect(page.getByText("At least 3 characters")).toBeVisible();
    await expect(page.getByText("Choose a category")).toBeVisible();
    await expect(page.getByLabel("Title", { exact: true })).toHaveAttribute("aria-invalid", "true");

    await fillProductForm(page, "Waistcoat without a photo");
    await page.getByRole("button", { name: "Create product" }).click();

    await expect(page.getByText("Add at least one photo.")).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/products\/new$/);
  });
});

test.describe("access control", () => {
  test("a guest is sent to sign in", async ({ page }) => {
    await page.goto("/admin/products/new");
    await page.waitForURL(/\/signin\?callbackUrl=%2Fadmin/);
  });

  test.describe("as a customer", () => {
    test.use({ storageState: AS_CUSTOMER });

    test("the admin area looks like it doesn't exist", async ({ page }) => {
      await open(page, "/admin/products/new");
      await expect(page.getByRole("heading", { name: "This one found a home" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Create product" })).toBeHidden();
    });
  });
});
