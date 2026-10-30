/** Only same-origin relative paths are allowed, never "//evil.com" or absolute URLs. */
export function safeCallbackUrl(value: unknown, fallback = "/account"): string {
  return typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.startsWith("/\\")
    ? value
    : fallback;
}
