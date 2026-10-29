import Link from "next/link";
import { BloomMark } from "@/components/brand/logo";
import { NewsletterForm } from "@/features/newsletter/newsletter-form";
import { site } from "@/lib/site";

const columns = [
  {
    title: "Shop",
    links: [
      { href: "/shop", label: "All pieces" },
      { href: "/shop?sort=newest", label: "New arrivals" },
      { href: "/drops", label: "Drops calendar" },
      { href: "/shop?sold=1", label: "Recently found homes" },
    ],
  },
  {
    title: "Second Bloom",
    links: [
      { href: "/#story", label: "Our story" },
      { href: "/sell", label: "Sell to us" },
      { href: "/account", label: "Your account" },
      { href: "/account/wishlist", label: "Wishlist" },
    ],
  },
];

/** Cached so the year is computed once per deployment, not on every request. */
async function CopyrightYear() {
  "use cache";
  return new Date().getFullYear();
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-sand/40">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div className="max-w-md">
          <BloomMark className="size-8" />
          <h2 className="mt-4 text-2xl">Letters from the rail</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            One short note before each drop. First looks, styling ideas, no clutter.
          </p>
          <NewsletterForm source="footer" className="mt-5" />
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="eyebrow font-sans">{column.title}</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="link-hand">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-border/70">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:justify-between sm:px-6 lg:px-8">
          <p>
            © <CopyrightYear /> {site.name}. Pre-loved, re-loved.
          </p>
          <p>Prices in USD · Payments processed securely by Stripe</p>
        </div>
      </div>
    </footer>
  );
}
