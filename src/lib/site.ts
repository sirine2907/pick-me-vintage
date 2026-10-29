export const site = {
  name: "Second Bloom",
  tagline: "Curated vintage, one of a kind.",
  description:
    "Second Bloom is a curated vintage and thrift shop for one-of-a-kind pieces — 70s denim, soft knits, slip dresses and office-core tailoring, each hand-picked, measured and honestly graded.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  email: "hello@secondbloom.shop",
  instagram: "https://instagram.com/",
} as const;

export const mainNav = [
  { href: "/shop", label: "Shop" },
  { href: "/drops", label: "Drops" },
  { href: "/shop?edit=70s-denim", label: "Edits" },
  { href: "/sell", label: "Sell to us" },
] as const;

export function absoluteUrl(path = "/"): string {
  return `${site.url}${path.startsWith("/") ? path : `/${path}`}`;
}
