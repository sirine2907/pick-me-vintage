import "server-only";
import { cookies } from "next/headers";

export const CART_COOKIE = "pmv_cart";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reads the cart id from the cookie. Safe to call from Server Components. */
export async function readCartId(): Promise<string | null> {
  const value = (await cookies()).get(CART_COOKIE)?.value;
  return value && UUID.test(value) ? value : null;
}

/**
 * Returns the current cart id, minting a new one if needed. Setting a cookie
 * is only allowed in Server Actions and Route Handlers.
 */
export async function getOrCreateCartId(): Promise<{ cartId: string; isNew: boolean }> {
  const existing = await readCartId();
  if (existing) return { cartId: existing, isNew: false };
  const cartId = crypto.randomUUID();
  (await cookies()).set(CART_COOKIE, cartId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return { cartId, isNew: true };
}
