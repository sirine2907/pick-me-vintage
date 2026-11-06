import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { BrandMark } from "@/components/brand/logo";
import { FadeIn } from "@/components/motion/fade-in";
import { ProductGridSkeleton } from "@/features/catalog/components/product-grid";
import { CameraIcon } from "lucide-react";
import { FeaturedEdits, FeaturedEditsSkeleton } from "@/features/home/featured-edits";
import { Hero, HeroSkeleton } from "@/features/home/hero";
import { NewArrivals } from "@/features/home/new-arrivals";
import { NewsletterForm } from "@/features/newsletter/newsletter-form";
import { OrganizationJsonLd } from "@/features/seo/json-ld";
import { emailEnabled } from "@/lib/email/enabled";
import { instagramUrl, site } from "@/lib/site";

function SectionHeading({
  eyebrow,
  title,
  href,
  linkLabel,
}: {
  eyebrow: string;
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-2 text-3xl sm:text-4xl">{title}</h2>
      </div>
      {href && (
        <Link
          href={href}
          className="link-hand hidden shrink-0 items-center gap-1 text-sm sm:inline-flex"
        >
          {linkLabel} <ArrowRightIcon className="size-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

const promises = [
  {
    title: "Mesurée, pas devinée",
    body: "Chaque pièce est mesurée à plat : comparez avec un vêtement que vous aimez déjà.",
  },
  {
    title: "Honnête sur les défauts",
    body: "Une petite reprise ou une couture passée font partie de l'histoire. On les photographie et on les décrit.",
  },
  {
    title: "Une seule, jamais deux",
    body: "Pas de réassort. Quand vous ajoutez une pièce au panier, elle vous est réservée 15 minutes.",
  },
];

export default function HomePage() {
  return (
    <>
      <OrganizationJsonLd />
      <Suspense fallback={<HeroSkeleton />}>
        <Hero />
      </Suspense>

      <Suspense fallback={<FeaturedEditsSkeleton />}>
        <FeaturedEdits />
      </Suspense>

      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Tout juste arrivé"
          title="Nouveautés"
          href="/shop"
          linkLabel="Tout voir"
        />
        <Suspense fallback={<ProductGridSkeleton count={8} className="lg:grid-cols-4" />}>
          <NewArrivals />
        </Suspense>
        <Link
          href="/shop"
          className="link-hand mt-8 inline-flex items-center gap-1 text-sm sm:hidden"
        >
          Tout voir <ArrowRightIcon className="size-4" aria-hidden="true" />
        </Link>
      </section>

      <section id="story" className="mt-24 scroll-mt-24 bg-sand/50 py-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 md:grid-cols-[1fr_1.2fr] lg:px-8">
          <FadeIn>
            <BrandMark className="size-10 text-terracotta-deep" />
            <p className="eyebrow mt-6">Notre histoire</p>
            <h2 className="mt-3 text-4xl leading-tight sm:text-5xl">
              Les beaux vêtements méritent{" "}
              <em className="text-terracotta-deep">une deuxième vie.</em>
            </h2>
          </FadeIn>
          <FadeIn delay={0.1}>
            <div className="space-y-5 text-base leading-relaxed text-foreground/85 sm:text-lg">
              <p>
                {site.name}, c&apos;est l&apos;amour de la fripe : des heures à fouiller les marchés
                et les ballots pour dénicher la pièce qui a une vraie histoire, celle qu&apos;on ne
                retrouvera nulle part ailleurs.
              </p>
              <p>
                On fait le tri pour vous. Chaque pièce est lavée, retouchée si besoin, mesurée à
                plat et photographiée honnêtement, défauts compris. Vous commandez, on vous appelle
                pour confirmer, et vous payez à la livraison.
              </p>
            </div>
            <ul className="mt-10 grid gap-6 sm:grid-cols-3">
              {promises.map((p) => (
                <li key={p.title} className="border-t border-foreground/20 pt-4">
                  <h3 className="font-heading text-lg">{p.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{p.body}</p>
                </li>
              ))}
            </ul>
          </FadeIn>
        </div>
      </section>

      <StayInTouch />
    </>
  );
}

/** Newsletter once email works, otherwise a nudge towards Instagram. */
function StayInTouch() {
  const instagram = instagramUrl();
  if (!emailEnabled() && !instagram) return null;
  return (
    <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-3xl bg-ink px-6 py-14 text-center text-cream sm:px-12">
        <p className="text-xs font-medium tracking-[0.18em] text-cream/80 uppercase">
          Les premières à voir, les premières servies
        </p>
        <h2 className="mx-auto mt-3 max-w-xl text-3xl sm:text-4xl">Ne ratez plus aucun drop.</h2>
        {emailEnabled() ? (
          <>
            <p className="mx-auto mt-3 max-w-md text-sm text-cream/80">
              Un petit mot avant chaque drop. Désinscription quand vous voulez.
            </p>
            <div className="mx-auto mt-7 max-w-md text-left">
              <NewsletterForm source="home" inverted />
            </div>
          </>
        ) : (
          <>
            <p className="mx-auto mt-3 max-w-md text-sm text-cream/80">
              Les nouveautés passent d&apos;abord en story. Abonnez-vous pour les voir en premier.
            </p>
            <a
              href={instagram!}
              rel="noopener"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-cream px-6 py-3 text-sm font-medium text-ink"
            >
              <CameraIcon className="size-4" aria-hidden="true" />@{site.contact.instagram}
            </a>
          </>
        )}
      </div>
    </section>
  );
}
