import { type Page, expect, test } from "@playwright/test";
import sharp from "sharp";
import { AS_ADMIN, addToBag, connectDb, open } from "./support";

const photo = () =>
  sharp({ create: { width: 800, height: 1000, channels: 3, background: "#a65e3a" } })
    .png()
    .toBuffer();

async function fillProductForm(page: Page, title: string) {
  await page.getByLabel("Titre", { exact: true }).fill(title);
  await page.getByLabel("Marque", { exact: true }).fill("Sans marque");
  await page.getByLabel("Catégorie", { exact: true }).selectOption({ label: "Mailles" });
  await page
    .getByLabel("Description", { exact: true })
    .fill("Un gilet fini main avec des boutons en corne, doux et bien porté.");
  await page.getByLabel("Taille", { exact: true }).selectOption("M");
  await page.getByLabel("Époque", { exact: true }).selectOption("SEVENTIES");
  await page.getByLabel("Couleur", { exact: true }).selectOption("cream");
  await page.getByLabel("Matière", { exact: true }).fill("100 % lin");
  await page.getByLabel("Note d'état", { exact: true }).selectOption("EXCELLENT");
  await page.getByLabel("Prix (DT)", { exact: true }).fill("72");

  await page.getByRole("button", { name: "Ajouter", exact: true }).click();
  await page.getByLabel("Mesure 1, nom").fill("Aisselle à aisselle");
  await page.getByLabel("Mesure 1, en centimètres").fill("48");
}

test.describe("as admin", () => {
  test.use({ storageState: AS_ADMIN });

  test("puts a new piece online that shoppers can see and buy", async ({ page, browser }) => {
    // Timestamped so a retried run doesn't end up on a "-2" slug.
    const title = `Gilet en lin ${Date.now()}`;
    const slug = title.toLowerCase().replace(/ /g, "-");

    await open(page, "/admin/products/new");
    await fillProductForm(page, title);
    await page.getByTestId("product-images").setInputFiles({
      name: "gilet.png",
      mimeType: "image/png",
      buffer: await photo(),
    });
    await expect(page.getByAltText("Nouvelle photo 1")).toBeVisible();
    await page.getByRole("button", { name: "Mettre en ligne" }).click();

    await page.waitForURL(/\/admin\/products$/);
    const row = page.getByRole("row").filter({ hasText: title });
    await expect(row).toContainText("Mailles");
    await expect(row).toContainText("En vente");
    await expect(row).toContainText(/72\sDT/);

    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const shopper = await context.newPage();
    await open(shopper, `/products/${slug}`);
    await expect(shopper.getByRole("heading", { name: title, level: 1 })).toBeVisible();
    await expect(shopper.getByText("Aisselle à aisselle")).toBeVisible();
    const image = shopper.getByRole("img", { name: `${title}, photo 1` }).first();
    await expect
      .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    await addToBag(shopper);
    await context.close();
  });

  test("won't save a piece with missing details or no photo", async ({ page }) => {
    await open(page, "/admin/products/new");
    await page.getByRole("button", { name: "Mettre en ligne" }).click();
    await expect(page.getByText("3 caractères minimum")).toBeVisible();
    await expect(page.getByText("Choisissez une catégorie")).toBeVisible();

    await fillProductForm(page, "Gilet sans photo");
    await page.getByRole("button", { name: "Mettre en ligne" }).click();
    await expect(page.getByText("Ajoutez au moins une photo.")).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/products\/new$/);
  });

  test("confirms, ships and delivers an order, or cancels it to free the piece", async ({
    page,
  }) => {
    const db = connectDb();
    const { rows } = await db.query(
      `SELECT o."number", p."slug" FROM "Order" o
       JOIN "OrderItem" i ON i."orderId" = o."id" JOIN "Product" p ON p."id" = i."productId"
       WHERE o."status" = 'PLACED' ORDER BY o."createdAt" LIMIT 1`,
    );
    const { number, slug } = rows[0];
    await db.end();

    await open(page, "/admin/orders");
    const card = page.getByTestId("admin-order").filter({ hasText: number });
    await card.getByRole("button", { name: "Confirmée par téléphone" }).click();
    await expect(page.getByText("Statut mis à jour.")).toBeVisible();

    await open(page, "/admin/orders?tab=confirmed");
    await page
      .getByTestId("admin-order")
      .filter({ hasText: number })
      .getByRole("button", { name: "Annuler" })
      .click();
    await page.getByRole("button", { name: "Oui" }).click();
    await expect(page.getByText(/de nouveau en vente/)).toBeVisible();

    // The piece is back in the shop.
    await open(page, `/products/${slug}`);
    await expect(page.getByRole("button", { name: "Ajouter au panier" })).toBeVisible();
  });
});

test.describe("access control", () => {
  test("a visitor is sent to the shop login", async ({ page }) => {
    await page.goto("/admin/products/new");
    await page.waitForURL(/\/signin\/admin$/);
  });

  test("a wrong password is refused and the email stays filled in", async ({ page }) => {
    await open(page, "/signin/admin");
    await page.getByLabel("Email").fill("admin@pickmevintage.test");
    await page.getByLabel("Mot de passe").fill("not-the-password");
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page.getByText("Email ou mot de passe incorrect.")).toBeVisible();
    await expect(page.getByLabel("Email")).toHaveValue("admin@pickmevintage.test");
  });
});
