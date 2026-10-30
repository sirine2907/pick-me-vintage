import { expect, test } from "@playwright/test";
import { AS_CUSTOMER, addToBag, open, settled } from "./support";

test.describe("guest purchase", () => {
  test("buys a piece from product page to confirmation", async ({ page }) => {
    await open(page, "/products/polka-dot-tea-dress");
    await addToBag(page);

    await open(page, "/cart");
    await expect(page.getByTestId("cart-item")).toHaveCount(1);
    await expect(page.getByTestId("cart-item")).toContainText("Polka dot tea dress");
    await expect(page.getByTestId("reservation-timer")).toBeVisible();
    // $48 piece plus $6.95 shipping.
    await expect(page.getByTestId("cart-total")).toHaveText("$54.95");

    await page.getByTestId("checkout-button").click();
    await page.waitForURL(/\/checkout\/mock\//);
    await settled(page);

    await page.getByLabel("Email", { exact: true }).fill("guest@example.com");
    await page.getByLabel("Full name").fill("Wren Guest");
    await page.getByLabel("Address", { exact: true }).fill("12 Orchard Road");
    await page.getByLabel("City").fill("Portland");
    await page.getByLabel("Postal code").fill("97209");
    await page.getByLabel("State / region").fill("OR");
    await page.getByTestId("mock-pay").click();

    await page.waitForURL(/\/checkout\/success/);
    const confirmation = page.getByTestId("order-confirmation");
    await expect(confirmation.getByRole("heading", { name: "It's all yours." })).toBeVisible();
    await expect(confirmation).toContainText("Polka dot tea dress");
    await expect(confirmation).toContainText("guest@example.com");
    await expect(confirmation).toContainText("Shipping to Wren Guest, 12 Orchard Road");

    // The piece is gone for good, and the bag is empty again.
    await open(page, "/products/polka-dot-tea-dress");
    await expect(page.getByTestId("sold-panel")).toBeVisible();
    await expect(page.getByRole("button", { name: "Add to bag", exact: true })).toBeHidden();

    await open(page, "/cart");
    await expect(page.getByText("Your bag is light as a feather")).toBeVisible();
  });

  test("shows a validation error when the payment form is incomplete", async ({ page }) => {
    await open(page, "/products/striped-poplin-button-down");
    await addToBag(page);
    await open(page, "/cart");
    await page.getByTestId("checkout-button").click();
    await page.waitForURL(/\/checkout\/mock\//);
    await settled(page);

    await page.getByTestId("mock-pay").click();

    await expect(page.getByText("Enter an email for the receipt")).toBeVisible();
    await expect(page).toHaveURL(/\/checkout\/mock\//);
  });

  test("keeps the piece held when checkout is cancelled", async ({ page }) => {
    await open(page, "/products/broderie-anglaise-peasant-top");
    await addToBag(page);
    await open(page, "/cart");
    await page.getByTestId("checkout-button").click();
    await page.waitForURL(/\/checkout\/mock\//);

    await page.getByRole("link", { name: /Back to Second Bloom/ }).click();

    await page.waitForURL(/\/cart\?checkout=cancelled/);
    await expect(page.getByText("Checkout cancelled.")).toBeVisible();
    await expect(page.getByTestId("cart-item")).toContainText("Broderie anglaise peasant top");
    await expect(page.getByTestId("reservation-timer")).toContainText("Held during checkout");
  });
});

test.describe("signed-in purchase", () => {
  test.use({ storageState: AS_CUSTOMER });

  test("uses a saved address and lists the order in the account", async ({ page }) => {
    await open(page, "/products/rust-shirt-dress-with-tortoiseshell-buttons");
    await addToBag(page);

    await open(page, "/cart");
    // Default address is preselected.
    await expect(page.getByRole("radio", { name: /42 Larkspur Lane/ })).toBeChecked();
    await page.getByTestId("checkout-button").click();
    await page.waitForURL(/\/checkout\/mock\//);
    await settled(page);

    // Email and shipping come from the account, so neither needs typing.
    await expect(page.getByLabel("Email", { exact: true })).toHaveValue(
      "customer@secondbloom.test",
    );
    await expect(page.getByLabel("Full name")).toBeHidden();
    await page.getByTestId("mock-pay").click();

    await page.waitForURL(/\/checkout\/success/);
    const confirmation = page.getByTestId("order-confirmation");
    await expect(confirmation.getByRole("heading", { name: "It's all yours." })).toBeVisible();
    await expect(confirmation).toContainText("Shipping to Juniper Hale, 42 Larkspur Lane");

    const eyebrow = await confirmation.getByText(/^Order /).innerText();
    const orderNumber = eyebrow.replace(/^Order /i, "");

    await open(page, "/account");
    const order = page.getByRole("link", { name: new RegExp(orderNumber) });
    await expect(order).toBeVisible();
    await expect(order).toContainText("Rust shirt dress with tortoiseshell buttons");
  });
});
