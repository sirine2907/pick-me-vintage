import type { NextRequest } from "next/server";
import { handlers } from "@/auth";
import { rateLimit } from "@/lib/rate-limit";

export const { GET } = handlers;

/** Sign-in attempts (magic link requests, OAuth starts) are rate limited per IP. */
export async function POST(request: NextRequest) {
  if (request.nextUrl.pathname.includes("/signin/")) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const result = await rateLimit("signIn", ip);
    if (!result.ok) {
      return new Response("Too many sign-in attempts. Please wait a few minutes.", {
        status: 429,
        headers: { "Retry-After": String(result.retryAfterSec) },
      });
    }
  }
  return handlers.POST(request);
}
