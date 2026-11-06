import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

/**
 * Fixed-window rate limiting backed by Postgres, so limits hold across
 * serverless instances without extra infrastructure. One atomic UPSERT per
 * check; old windows are swept by the maintenance cron.
 */

export const LIMITS = {
  /** Magic-link requests per IP. */
  signIn: { limit: 5, windowSec: 10 * 60 },
  /** Magic-link requests per email address. */
  signInEmail: { limit: 3, windowSec: 10 * 60 },
  /** Admin password attempts per IP. */
  passwordSignIn: { limit: 8, windowSec: 15 * 60 },
  form: { limit: 10, windowSec: 10 * 60 },
  /** Cash-on-delivery orders per IP and per phone number (stops fake orders). */
  order: { limit: 5, windowSec: 60 * 60 },
  orderPhone: { limit: 4, windowSec: 24 * 60 * 60 },
  /** Order tracking lookups per IP. */
  trackOrder: { limit: 20, windowSec: 10 * 60 },
  sellRequest: { limit: 5, windowSec: 60 * 60 },
  cart: { limit: 60, windowSec: 60 },
} as const;

export type LimitName = keyof typeof LIMITS;

export type RateLimitResult = { ok: boolean; remaining: number; retryAfterSec: number };

export async function rateLimit(name: LimitName, identifier: string): Promise<RateLimitResult> {
  if (process.env.RATE_LIMIT_DISABLED === "true") {
    return { ok: true, remaining: Infinity, retryAfterSec: 0 };
  }
  const { limit, windowSec } = LIMITS[name];
  const now = Date.now();
  const windowStart = Math.floor(now / (windowSec * 1000)) * windowSec * 1000;
  const expiresAt = new Date(windowStart + windowSec * 1000);
  const key = `${name}:${identifier}:${windowStart}`;

  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "expiresAt")
    VALUES (${key}, 1, ${expiresAt})
    ON CONFLICT ("key") DO UPDATE SET "count" = "RateLimit"."count" + 1
    RETURNING "count"
  `;
  const count = Number(rows[0]?.count ?? 1);
  return {
    ok: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSec: Math.ceil((expiresAt.getTime() - now) / 1000),
  };
}

/** Best-effort client IP. Behind Vercel or a reverse proxy this is the real client. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "unknown";
}

export class RateLimitError extends Error {
  constructor(public retryAfterSec: number) {
    super("Too many requests");
  }
}

/** Throws RateLimitError when the caller is over the limit. */
export async function enforceRateLimit(name: LimitName, identifier?: string) {
  const id = identifier ?? (await clientIp());
  const result = await rateLimit(name, id);
  if (!result.ok) throw new RateLimitError(result.retryAfterSec);
}
