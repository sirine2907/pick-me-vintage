import { CameraIcon, MailIcon, MessageCircleIcon, PhoneIcon } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/brand/logo";
import { formatPhone } from "@/features/account/schemas";
import { NewsletterForm } from "@/features/newsletter/newsletter-form";
import { emailEnabled } from "@/lib/email/enabled";
import { instagramUrl, site, whatsappUrl } from "@/lib/site";

const shopLinks = [
  { href: "/shop", label: "Toutes les pièces" },
  { href: "/shop?sort=newest", label: "Nouveautés" },
  { href: "/drops", label: "Calendrier des drops" },
  { href: "/shop?sold=1", label: "Déjà parties" },
];

const helpLinks = [
  { href: "/#story", label: "Notre histoire" },
  { href: "/track", label: "Suivre ma commande" },
  { href: "/sell", label: "Vendre chez nous" },
];

/** Cached so the year is computed once per deployment, not on every request. */
async function CopyrightYear() {
  "use cache";
  return new Date().getFullYear();
}

export function SiteFooter() {
  const instagram = instagramUrl();
  const whatsapp = whatsappUrl();
  const { phone, email } = site.contact;

  return (
    <footer className="mt-24 border-t border-border bg-sand/40">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div className="max-w-md">
          <BrandMark className="size-8" />
          {emailEnabled() ? (
            <>
              <h2 className="mt-4 text-2xl">Les nouvelles du portant</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Un petit mot avant chaque drop. Les nouveautés en avant-première, rien de plus.
              </p>
              <NewsletterForm source="footer" className="mt-5" />
            </>
          ) : (
            <>
              <h2 className="mt-4 text-2xl">Une question ?</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Taille, mesures, photos en plus : écrivez-nous, on répond vite.
              </p>
            </>
          )}
          <ul className="mt-5 space-y-2 text-sm">
            {instagram && (
              <li>
                <a
                  href={instagram}
                  className="link-hand inline-flex items-center gap-2"
                  rel="noopener"
                >
                  <CameraIcon className="size-4" aria-hidden="true" />@{site.contact.instagram}
                </a>
              </li>
            )}
            {whatsapp && (
              <li>
                <a
                  href={whatsapp}
                  className="link-hand inline-flex items-center gap-2"
                  rel="noopener"
                >
                  <MessageCircleIcon className="size-4" aria-hidden="true" />
                  WhatsApp
                </a>
              </li>
            )}
            {phone && (
              <li>
                <a href={`tel:+216${phone}`} className="link-hand inline-flex items-center gap-2">
                  <PhoneIcon className="size-4" aria-hidden="true" />
                  {formatPhone(phone)}
                </a>
              </li>
            )}
            {email && (
              <li>
                <a href={`mailto:${email}`} className="link-hand inline-flex items-center gap-2">
                  <MailIcon className="size-4" aria-hidden="true" />
                  {email}
                </a>
              </li>
            )}
          </ul>
        </div>
        <nav aria-label="Boutique">
          <h2 className="eyebrow font-sans">Boutique</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {shopLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="link-hand">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={site.name}>
          <h2 className="eyebrow font-sans">{site.name}</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {helpLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="link-hand">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-border/70">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:justify-between sm:px-6 lg:px-8">
          <p>
            © <CopyrightYear /> {site.name}. Déjà aimé, encore aimé.
          </p>
          <p>Prix en dinars tunisiens · Paiement en espèces à la livraison</p>
        </div>
      </div>
    </footer>
  );
}
