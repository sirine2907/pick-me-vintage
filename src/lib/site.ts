export const site = {
  name: "Pick Me Vintage",
  tagline: "Friperie vintage, pièces uniques.",
  description:
    "Pick Me Vintage, la friperie vintage en ligne en Tunisie : des pièces uniques choisies une par une, mesurées et décrites honnêtement. Livraison partout en Tunisie, paiement à la livraison.",
  url: (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  // Contact details shown in the footer and on the order pages.
  // Leave a value empty ("") to hide it.
  contact: {
    /** 8 digits, e.g. "22123456". Also used for the WhatsApp link. */
    phone: "",
    /** Instagram username without the @, e.g. "pickmevintage". */
    instagram: "",
    email: "",
  },
} as const;

export const mainNav = [
  { href: "/shop", label: "Boutique" },
  { href: "/drops", label: "Drops" },
  { href: "/shop?sort=newest", label: "Nouveautés" },
  { href: "/sell", label: "Vendre chez nous" },
] as const;

export function absoluteUrl(path = "/"): string {
  return `${site.url}${path.startsWith("/") ? path : `/${path}`}`;
}

export function instagramUrl(): string | null {
  return site.contact.instagram ? `https://instagram.com/${site.contact.instagram}` : null;
}

export function whatsappUrl(text?: string): string | null {
  if (!site.contact.phone) return null;
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/216${site.contact.phone}${query}`;
}
