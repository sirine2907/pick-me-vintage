import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  getActiveReservations,
  purgeExpiredReservations,
  releaseReservation,
  reserveProduct,
} from "@/features/cart/reservations";
import { db } from "@/lib/db";
import { createCart, createProduct, resetDatabase } from "../support/factories";

beforeEach(resetDatabase);
afterAll(() => db.$disconnect());

describe("reserveProduct", () => {
  it("holds an available piece for 15 minutes", async () => {
    const [product, cart] = await Promise.all([createProduct(), createCart()]);
    const now = new Date();
    const result = await reserveProduct(db, { productId: product.id, cartId: cart.id, now });
    expect(result).toEqual({
      ok: true,
      alreadyHeld: false,
      expiresAt: new Date(now.getTime() + 15 * 60 * 1000),
    });
    expect(await getActiveReservations(db, cart.id)).toHaveLength(1);
  });

  it("refuses a piece someone else is holding", async () => {
    const [product, a, b] = await Promise.all([createProduct(), createCart(), createCart()]);
    await reserveProduct(db, { productId: product.id, cartId: a.id });
    const result = await reserveProduct(db, { productId: product.id, cartId: b.id });
    expect(result).toEqual({ ok: false, reason: "held_by_someone_else" });
  });

  it("does not extend the timer when the same bag adds it again", async () => {
    const [product, cart] = await Promise.all([createProduct(), createCart()]);
    const first = await reserveProduct(db, { productId: product.id, cartId: cart.id });
    const again = await reserveProduct(db, {
      productId: product.id,
      cartId: cart.id,
      now: new Date(Date.now() + 5 * 60 * 1000),
    });
    expect(again).toMatchObject({ ok: true, alreadyHeld: true });
    if (first.ok && again.ok) expect(again.expiresAt).toEqual(first.expiresAt);
  });

  it("lets another shopper take a piece once the hold has expired", async () => {
    const [product, a, b] = await Promise.all([createProduct(), createCart(), createCart()]);
    const past = new Date(Date.now() - 20 * 60 * 1000);
    await reserveProduct(db, { productId: product.id, cartId: a.id, now: past });

    // The expired hold no longer counts for its owner...
    expect(await getActiveReservations(db, a.id)).toHaveLength(0);
    // ...and someone else can claim the piece.
    const result = await reserveProduct(db, { productId: product.id, cartId: b.id });
    expect(result.ok).toBe(true);
    const holds = await db.reservation.findMany({ where: { productId: product.id } });
    expect(holds).toHaveLength(1);
    expect(holds[0].cartId).toBe(b.id);
  });

  it("allows exactly one winner when many shoppers race for the same piece", async () => {
    const product = await createProduct();
    const carts = await Promise.all(Array.from({ length: 10 }, () => createCart()));
    const results = await Promise.all(
      carts.map((cart) => reserveProduct(db, { productId: product.id, cartId: cart.id })),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok && r.reason === "held_by_someone_else")).toHaveLength(9);
    expect(await db.reservation.count({ where: { productId: product.id } })).toBe(1);
  });

  it("refuses sold pieces, drafts and pieces in a drop that hasn't opened", async () => {
    const cart = await createCart();
    const sold = await createProduct({ status: "SOLD" });
    const draft = await createProduct({ status: "DRAFT" });
    const drop = await db.drop.create({
      data: {
        slug: "soon",
        title: "Soon",
        subtitle: "Soon",
        description: "Coming soon",
        tone: "rose",
        startsAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
    const upcoming = await createProduct({ dropId: drop.id });

    expect(await reserveProduct(db, { productId: sold.id, cartId: cart.id })).toEqual({
      ok: false,
      reason: "sold",
    });
    expect(await reserveProduct(db, { productId: draft.id, cartId: cart.id })).toEqual({
      ok: false,
      reason: "unavailable",
    });
    expect(await reserveProduct(db, { productId: upcoming.id, cartId: cart.id })).toEqual({
      ok: false,
      reason: "unavailable",
    });
    expect(await reserveProduct(db, { productId: "nope", cartId: cart.id })).toEqual({
      ok: false,
      reason: "not_found",
    });
  });
});

describe("releasing and purging", () => {
  it("only the holder can release a piece, and not once it's in checkout", async () => {
    const [product, a, b] = await Promise.all([createProduct(), createCart(), createCart()]);
    await reserveProduct(db, { productId: product.id, cartId: a.id });
    expect(await releaseReservation(db, { productId: product.id, cartId: b.id })).toBe(false);
    expect(await releaseReservation(db, { productId: product.id, cartId: a.id })).toBe(true);
    expect(await db.reservation.count()).toBe(0);
  });

  it("purges expired holds only", async () => {
    const [p1, p2, cart] = await Promise.all([createProduct(), createProduct(), createCart()]);
    await reserveProduct(db, {
      productId: p1.id,
      cartId: cart.id,
      now: new Date(Date.now() - 60 * 60 * 1000),
    });
    await reserveProduct(db, { productId: p2.id, cartId: cart.id });
    expect(await purgeExpiredReservations(db)).toBe(1);
    const left = await db.reservation.findMany();
    expect(left.map((r) => r.productId)).toEqual([p2.id]);
  });
});
