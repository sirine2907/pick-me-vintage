import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { BloomMark } from "@/components/brand/logo";
import { FadeIn } from "@/components/motion/fade-in";
import { ProductGridSkeleton } from "@/features/catalog/components/product-grid";
import { FeaturedEdits, FeaturedEditsSkeleton } from "@/features/home/featured-edits";
import { Hero, HeroSkeleton } from "@/features/home/hero";
import { NewArrivals } from "@/features/home/new-arrivals";
import { NewsletterForm } from "@/features/newsletter/newsletter-form";
import { OrganizationJsonLd } from "@/features/seo/json-ld";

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
    title: "Measured, not guessed",
    body: "Every piece is laid flat and measured, so you can compare it to something you already love.",
  },
  {
    title: "Honest about flaws",
    body: "A tiny darn or a faded seam is part of the story. We photograph and describe every one.",
  },
  {
    title: "Only ever one",
    body: "No restocks, no duplicates. When you add a piece to your bag we hold it for you for 15 minutes.",
  },
];

export default function HomePage() {
  return (
    <>
      <OrganizationJsonLd />
      <Suspense fallback={<HeroSkeleton />}>
        <Hero />
      </Suspense>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-labelledby="edits-heading">
        <FadeIn>
          <div className="mb-8">
            <p className="eyebrow">Featured edits</p>
            <h2 id="edits-heading" className="mt-2 text-3xl sm:text-4xl">
              Three moods, hand-pulled from the rail
            </h2>
          </div>
        </FadeIn>
        <Suspense fallback={<FeaturedEditsSkeleton />}>
          <FeaturedEdits />
        </Suspense>
      </section>

      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Just in"
          title="New arrivals"
          href="/shop"
          linkLabel="Shop everything"
        />
        <Suspense fallback={<ProductGridSkeleton count={8} className="lg:grid-cols-4" />}>
          <NewArrivals />
        </Suspense>
        <Link
          href="/shop"
          className="link-hand mt-8 inline-flex items-center gap-1 text-sm sm:hidden"
        >
          Shop everything <ArrowRightIcon className="size-4" aria-hidden="true" />
        </Link>
      </section>

      <section id="story" className="mt-24 scroll-mt-24 bg-sand/50 py-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 md:grid-cols-[1fr_1.2fr] lg:px-8">
          <FadeIn>
            <BloomMark className="size-10 text-terracotta-deep" />
            <p className="eyebrow mt-6">Our story</p>
            <h2 className="mt-3 text-4xl leading-tight sm:text-5xl">
              Clothes deserve a <em className="text-terracotta-deep">second bloom.</em>
            </h2>
          </FadeIn>
          <FadeIn delay={0.1}>
            <div className="space-y-5 text-base leading-relaxed text-foreground/85 sm:text-lg">
              <p>
                Second Bloom started on a Sunday morning at a flea market, with a camel coat that
                was too good to leave behind and too big to fit. We passed it on to a friend, and
                she still wears it every winter.
              </p>
              <p>
                Now we spend our weekends digging through estate sales and market stalls so you
                don&apos;t have to. Each piece is cleaned, mended where it needs it, measured flat
                and photographed honestly, flaws and all.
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

      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-ink px-6 py-14 text-center text-cream sm:px-12">
          <p className="text-xs font-medium tracking-[0.18em] text-cream/80 uppercase">
            First looks, first dibs
          </p>
          <h2 className="mx-auto mt-3 max-w-xl text-3xl sm:text-4xl">
            Get the drop list a day early.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-cream/80">
            One letter before every drop. Unsubscribe whenever, no hard feelings.
          </p>
          <div className="mx-auto mt-7 max-w-md text-left">
            <NewsletterForm source="home" inverted />
          </div>
        </div>
      </section>
    </>
  );
}
