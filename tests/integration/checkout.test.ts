import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { reserveProduct } from "@/features/cart/reservations";
import { CHECKOUT_HOLD_MS, MAX_HOLD_MS } from "@/features/cart/reservation-time";
import {
  CheckoutError,
  extendHoldsForCheckout,
  placeOrder,
  updateOrderStatus,
} from "@/features/checkout/orders";
import { db } from "@/lib/db";
import { createCart, createProduct, resetDatabase } from "../support/factories";

beforeEach(resetDatabase);
afterAll(() => db.$disconnect());

async function bagWith(prices: number[]) {
  const cart = await createCart();
  const products = await Promise.all(
    prices.map((priceMillimes) => createProduct({ priceMillimes })),
  );
  for (const p of products) await reserveProduct(db, { productId: p.id, cartId: cart.id });
  return { cart, products };
}

const customer = {
  customerName: "Ines Trabelsi",
  phone: "98765432",
  email: "ines@example.com",
  note: "Appelez après 18h",
  address: {
    name: "Ines Trabelsi",
    phone: "98765432",
    governorate: "Sfax",
    city: "Sfax Ville",
    line1: "Route de Tunis km 4",
  },
};

describe("placeOrder (cash on delivery)", () => {
  it("creates the order with price snapshots, marks the pieces sold and drops the holds", async () => {
    const { cart, products } = await bagWith([45000, 30000]);
    const order = await placeOrder(db, { cartId: cart.id, ...customer });

    expect(order.status).toBe("PLACED");
    expect(order.number).toMatch(/^PMV-/);
    expect(order).toMatchObject({
      subtotalMillimes: 75000,
      shippingMillimes: 8000,
      totalMillimes: 83000,
      phone: "98765432",
      note: "Appelez après 18h",
    });
    const items = await db.orderItem.findMany({ where: { orderId: order.id } });
    expect(items.map((i) => i.priceMillimes).sort()).toEqual([30000, 45000]);

    const after = await db.product.findMany({ where: { id: { in: products.map((p) => p.id) } } });
    expect(after.every((p) => p.status === "SOLD" && p.soldAt)).toBe(true);
    expect(await db.reservation.count()).toBe(0);
  });

  it("delivers free above the threshold", async () => {
    const { cart } = await bagWith([150000, 60000]);
    const order = await placeOrder(db, { cartId: cart.id, ...customer });
    expect(order.shippingMillimes).toBe(0);
    expect(order.totalMillimes).toBe(210000);
  });

  it("refuses an empty bag", async () => {
    const cart = await createCart();
    await expect(placeOrder(db, { cartId: cart.id, ...customer })).rejects.toThrow(CheckoutError);
  });

  it("ignores expired holds, so a piece can't be bought after its time ran out", async () => {
    const { cart, products } = await bagWith([45000]);
    await db.reservation.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    await expect(placeOrder(db, { cartId: cart.id, ...customer })).rejects.toThrow(CheckoutError);
    const product = await db.product.findUniqueOrThrow({ where: { id: products[0].id } });
    expect(product.status).toBe("AVAILABLE");
    expect(await db.order.count()).toBe(0);
  });

  it("rolls everything back if one piece was sold in the meantime", async () => {
    const { cart, products } = await bagWith([45000, 30000]);
    await db.product.update({ where: { id: products[1].id }, data: { status: "SOLD" } });

    await expect(placeOrder(db, { cartId: cart.id, ...customer })).rejects.toThrow(
      /n'est plus disponible/,
    );
    const first = await db.product.findUniqueOrThrow({ where: { id: products[0].id } });
    expect(first.status).toBe("AVAILABLE");
    expect(await db.order.count()).toBe(0);
    expect(await db.reservation.count()).toBe(2);
  });

  it("only lets one of two simultaneous orders for the same bag through", async () => {
    const { cart } = await bagWith([45000]);
    const results = await Promise.allSettled([
      placeOrder(db, { cartId: cart.id, ...customer }),
      placeOrder(db, { cartId: cart.id, ...customer }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await db.order.count()).toBe(1);
  });
});

describe("extendHoldsForCheckout", () => {
  it("gives the shopper time to fill the form", async () => {
    const { cart } = await bagWith([45000]);
    expect(await extendHoldsForCheckout(db, cart.id)).toBe(1);
    const hold = await db.reservation.findFirstOrThrow({ where: { cartId: cart.id } });
    const minutesLeft = (hold.expiresAt.getTime() - Date.now()) / 60_000;
    expect(minutesLeft).toBeGreaterThan(CHECKOUT_HOLD_MS / 60_000 - 1);
  });

  it("stops extending a hold once it is close to the one hour limit", async () => {
    const { cart } = await bagWith([45000]);
    const createdAt = new Date(Date.now() - MAX_HOLD_MS + 5 * 60_000);
    await db.reservation.updateMany({ data: { createdAt } });
    expect(await extendHoldsForCheckout(db, cart.id)).toBe(0);
  });
});

describe("updateOrderStatus", () => {
  async function placedOrder() {
    const { cart, products } = await bagWith([45000]);
    const order = await placeOrder(db, { cartId: cart.id, ...customer });
    return { order, product: products[0] };
  }

  it("walks an order from placed to delivered and stamps each step", async () => {
    const { order } = await placedOrder();
    for (const to of ["CONFIRMED", "SHIPPED", "DELIVERED"] as const) {
      expect(await updateOrderStatus(db, { orderId: order.id, to })).toBe(true);
    }
    const saved = await db.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(saved.status).toBe("DELIVERED");
    expect(saved.confirmedAt && saved.shippedAt && saved.deliveredAt).toBeTruthy();
  });

  it("refuses to skip steps or go backwards", async () => {
    const { order } = await placedOrder();
    expect(await updateOrderStatus(db, { orderId: order.id, to: "DELIVERED" })).toBe(false);
    expect(await updateOrderStatus(db, { orderId: order.id, to: "PLACED" })).toBe(false);
    const saved = await db.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(saved.status).toBe("PLACED");
  });

  it("puts the pieces back on sale when an order is cancelled", async () => {
    const { order, product } = await placedOrder();
    expect(await updateOrderStatus(db, { orderId: order.id, to: "CANCELLED" })).toBe(true);
    const after = await db.product.findUniqueOrThrow({ where: { id: product.id } });
    expect(after.status).toBe("AVAILABLE");
    expect(after.soldAt).toBeNull();
    // A cancelled order is final.
    expect(await updateOrderStatus(db, { orderId: order.id, to: "CONFIRMED" })).toBe(false);
  });

  it("puts the pieces back on sale when the customer refuses the parcel", async () => {
    const { order, product } = await placedOrder();
    await updateOrderStatus(db, { orderId: order.id, to: "CONFIRMED" });
    await updateOrderStatus(db, { orderId: order.id, to: "SHIPPED" });
    expect(await updateOrderStatus(db, { orderId: order.id, to: "RETURNED" })).toBe(true);
    const after = await db.product.findUniqueOrThrow({ where: { id: product.id } });
    expect(after.status).toBe("AVAILABLE");
  });

  it("treats a double click as one change", async () => {
    const { order } = await placedOrder();
    const results = await Promise.all([
      updateOrderStatus(db, { orderId: order.id, to: "CONFIRMED" }),
      updateOrderStatus(db, { orderId: order.id, to: "CONFIRMED" }),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });
});
