import { type Page, expect, test } from "@playwright/test";
import { addToBag, open, settled } from "./support";

/** Intl puts no-break spaces in prices. */
const price = (text: string) => new RegExp(text.replace(" ", "\\s"));

async function fillCheckout(page: Page) {
  await page.getByLabel("Nom et prénom").fill("Sami Ben Ali");
  await page.getByLabel("Téléphone").fill("+216 22 333 444");
  await page.getByLabel("Gouvernorat").selectOption("Sousse");
  await page.getByLabel("Ville / délégation").fill("Sahloul");
  await page.getByLabel("Adresse", { exact: true }).fill("Rue Ibn Khaldoun 14");
}

async function toCheckout(page: Page, slug: string) {
  await open(page, `/products/${slug}`);
  await addToBag(page);
  await open(page, "/cart");
  await page.getByTestId("checkout-button").click();
  await page.waitForURL(/\/checkout$/);
  await settled(page);
}

test("orders a piece with cash on delivery and tracks it", async ({ page, browser }) => {
  await open(page, "/products/robe-a-pois");
  await addToBag(page);

  await open(page, "/cart");
  await expect(page.getByTestId("cart-item")).toHaveCount(1);
  await expect(page.getByTestId("cart-item")).toContainText("Robe à pois");
  await expect(page.getByTestId("reservation-timer")).toBeVisible();
  // 48 DT piece plus 8 DT delivery.
  await expect(page.getByTestId("cart-total")).toHaveText(price("56 DT"));

  await page.getByTestId("checkout-button").click();
  await page.waitForURL(/\/checkout$/);
  await settled(page);
  await fillCheckout(page);
  await page.getByLabel(/Un message pour nous/).fill("Appelez après 18h");
  await page.getByTestId("place-order-button").click();

  await page.waitForURL(/\/checkout\/success/);
  const confirmation = page.getByTestId("order-confirmation");
  await expect(confirmation.getByRole("heading", { name: "Merci Sami !" })).toBeVisible();
  await expect(confirmation).toContainText("Robe à pois");
  await expect(confirmation).toContainText("22 333 444");
  await expect(confirmation).toContainText("Rue Ibn Khaldoun 14, Sahloul, Sousse");
  const number = (await confirmation.getByText(/^Commande /).textContent())!.replace(
    "Commande ",
    "",
  );

  // The piece is sold, and the bag is empty again.
  await open(page, "/products/robe-a-pois");
  await expect(page.getByTestId("sold-panel")).toBeVisible();
  await open(page, "/cart");
  await expect(page.getByText("Votre panier est léger comme une plume")).toBeVisible();

  // Someone else can follow the order with its number and the phone, nothing less.
  const other = await (await browser.newContext()).newPage();
  await open(other, "/track");
  await other.getByLabel("Numéro de commande").fill(number);
  await other.getByLabel("Téléphone").fill("22111111");
  await other.getByRole("button", { name: "Suivre" }).click();
  await expect(other.getByText("Aucune commande ne correspond")).toBeVisible();
  await other.getByLabel("Numéro de commande").fill(number);
  await other.getByLabel("Téléphone").fill("22 333 444");
  await other.getByRole("button", { name: "Suivre" }).click();
  await expect(other.getByTestId("tracked-order")).toContainText("Reçue · on vous appelle");

  // And the confirmation page is not readable without the buyer's cookie.
  await other.goto(`/checkout/success?order=${number}`);
  await other.waitForURL(/\/track$/);
});

test("checks the delivery form before sending the order", async ({ page }) => {
  await toCheckout(page, "chemise-rayee-en-popeline");
  await page.getByTestId("place-order-button").click();

  await expect(page.getByText("Indiquez le nom et prénom")).toBeVisible();
  await expect(page.getByText("Choisissez un gouvernorat")).toBeVisible();

  await fillCheckout(page);
  await page.getByLabel("Téléphone").fill("123");
  await page.getByTestId("place-order-button").click();
  await expect(page.getByText("Numéro tunisien à 8 chiffres")).toBeVisible();
  await expect(page).toHaveURL(/\/checkout$/);
});

test("an optional email can be left empty or filled in", async ({ page }) => {
  await toCheckout(page, "blouse-paysanne-en-broderie-anglaise");
  await fillCheckout(page);
  await page.getByLabel(/^Email/).fill("pas-un-email");
  await page.getByTestId("place-order-button").click();
  await expect(page.getByText("Adresse email invalide")).toBeVisible();

  await page.getByLabel(/^Email/).fill("sami@example.com");
  await page.getByTestId("place-order-button").click();
  await page.waitForURL(/\/checkout\/success/);
  await expect(page.getByTestId("order-confirmation")).toContainText(
    "Blouse paysanne en broderie anglaise",
  );
});
