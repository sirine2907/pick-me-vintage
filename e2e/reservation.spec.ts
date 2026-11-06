import { type Browser, type Page, expect, test } from "@playwright/test";
import { addToBag, connectDb, open } from "./support";

const db = connectDb();

test.afterAll(() => db.end());

const reservationCount = async (slug: string) => {
  const { rows } = await db.query(
    `SELECT count(*)::int AS count FROM "Reservation" r
     JOIN "Product" p ON p."id" = r."productId" WHERE p."slug" = $1`,
    [slug],
  );
  return rows[0].count as number;
};

/** A second shopper needs their own cookies, so each one gets a fresh context. */
async function newShopper(browser: Browser) {
  const context = await browser.newContext();
  return context.newPage();
}

const inBagLink = (page: Page) => page.getByRole("link", { name: /Dans votre panier/ });
// exact: the error toast repeats this sentence inside a longer message.
const heldNotice = (page: Page) =>
  page.getByText("Quelqu'un l'a dans son panier en ce moment.", { exact: true });
const addButton = (page: Page) =>
  page.getByRole("button", { name: "Ajouter au panier", exact: true });

test("a held piece can't be added by another shopper", async ({ browser }) => {
  const path = "/products/caraco-champagne-borde-de-dentelle";
  const first = await newShopper(browser);
  const second = await newShopper(browser);

  await open(first, path);
  await addToBag(first);

  await open(second, path);
  await expect(heldNotice(second)).toBeVisible();
  await expect(addButton(second)).toBeHidden();
});

test("only one shopper wins when both add at the same moment", async ({ browser }) => {
  const slug = "chemise-western-a-pressions";
  const first = await newShopper(browser);
  const second = await newShopper(browser);

  await Promise.all([open(first, `/products/${slug}`), open(second, `/products/${slug}`)]);
  await Promise.all([addButton(first).click(), addButton(second).click()]);

  // Each page ends up in one of two states once its action has returned.
  for (const shopper of [first, second]) {
    await expect(inBagLink(shopper).or(heldNotice(shopper))).toBeVisible();
  }
  const winners = (await inBagLink(first).count()) + (await inBagLink(second).count());
  expect(winners).toBe(1);

  expect(await reservationCount(slug)).toBe(1);

  const [winner, loser] = (await inBagLink(first).count()) ? [first, second] : [second, first];
  await open(winner, "/cart");
  await expect(winner.getByTestId("cart-item")).toHaveCount(1);
  await open(loser, "/cart");
  await expect(loser.getByText("Votre panier est léger comme une plume")).toBeVisible();
});

test("removing a piece puts it back on the rail", async ({ browser }) => {
  const path = "/products/pull-col-rond-en-cachemire-avoine";
  const first = await newShopper(browser);
  const second = await newShopper(browser);

  await open(first, path);
  await addToBag(first);
  await open(second, path);
  await expect(heldNotice(second)).toBeVisible();

  await open(first, "/cart");
  await first
    .getByRole("button", { name: "Retirer Pull col rond en cachemire avoine du panier" })
    .click();
  await expect(first.getByText("Votre panier est léger comme une plume")).toBeVisible();

  await open(second, path);
  await addToBag(second);
  await expect(inBagLink(second)).toBeVisible();
});

test("an expired hold frees the piece for the next shopper", async ({ browser }) => {
  const slug = "pull-a-empiecement-jacquard";
  const first = await newShopper(browser);
  const second = await newShopper(browser);

  await open(first, `/products/${slug}`);
  await addToBag(first);
  await open(second, `/products/${slug}`);
  await expect(heldNotice(second)).toBeVisible();

  // Fast-forward the 15 minutes instead of waiting them out.
  await db.query(
    `UPDATE "Reservation" SET "expiresAt" = '2000-01-01'
     WHERE "productId" = (SELECT "id" FROM "Product" WHERE "slug" = $1)`,
    [slug],
  );

  await open(second, `/products/${slug}`);
  await addToBag(second);

  await open(first, "/cart");
  await expect(first.getByText("Votre panier est léger comme une plume")).toBeVisible();
  await open(second, "/cart");
  await expect(second.getByTestId("cart-item")).toContainText("Pull à empiècement jacquard");
});
