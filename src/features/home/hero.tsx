import { ArrowRightIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getHeroDrop } from "@/features/drops/queries";

const frames = [
  "left-[6%] top-[6%] w-[46%] -rotate-[5deg] z-10",
  "right-[4%] top-0 w-[44%] rotate-[4deg]",
  "left-[28%] bottom-0 w-[46%] rotate-[1.5deg] z-20",
];

export async function Hero() {
  await connection();
  const drop = await getHeroDrop();
  const live = drop ? drop.startsAt <= new Date() : false;

  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pt-10 pb-16 sm:px-6 md:grid-cols-[1.05fr_1fr] md:pt-16 lg:px-8 lg:pb-24">
        <div>
          <p className="eyebrow">
            {drop ? (
              <>
                <span className="mr-2 inline-block size-2 rounded-full bg-terracotta align-middle motion-safe:animate-pulse" />
                {drop.subtitle}
              </>
            ) : (
              "Nouvelles pièces chaque semaine"
            )}
          </p>
          <h1 className="mt-4 text-[2.75rem] leading-[1.02] font-light sm:text-6xl lg:text-7xl">
            {drop ? (
              <>
                {drop.title}
                <em className="block font-normal text-terracotta-deep italic">
                  {live ? "c'est maintenant." : "arrive bientôt."}
                </em>
              </>
            ) : (
              <>
                Déjà aimé,
                <em className="block text-terracotta-deep">encore aimé.</em>
              </>
            )}
          </h1>
          <p className="mt-6 max-w-md text-base text-muted-foreground sm:text-lg">
            {drop?.description ??
              "Du vintage choisi à la main, mesuré et décrit honnêtement. Chaque pièce est unique. Paiement à la livraison partout en Tunisie."}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/shop">
                {live ? "Voir le drop" : "Voir les nouveautés"}
                <ArrowRightIcon data-icon="inline-end" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/drops">Calendrier des drops</Link>
            </Button>
          </div>
        </div>

        <div className="relative mx-auto aspect-[5/4] w-full max-w-xl" aria-hidden={!drop}>
          {drop?.previews.slice(0, 3).map((image, i) => (
            <div
              key={image.url}
              className={`absolute rounded-xl bg-paper p-2 pb-8 shadow-[0_18px_40px_-20px_rgba(43,37,34,.45)] ${frames[i]}`}
            >
              <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-sand">
                <Image
                  src={image.url}
                  alt={image.alt}
                  fill
                  priority={i === 0}
                  fetchPriority={i === 0 ? "high" : "auto"}
                  sizes="(min-width: 768px) 22vw, 45vw"
                  placeholder={image.blurDataUrl ? "blur" : "empty"}
                  blurDataURL={image.blurDataUrl ?? undefined}
                  className="object-cover"
                />
              </div>
            </div>
          ))}
          <svg
            viewBox="0 0 120 120"
            className="absolute -right-2 bottom-[8%] z-30 size-24 text-terracotta-deep motion-safe:animate-[spin_24s_linear_infinite] sm:size-28"
            aria-hidden="true"
          >
            <defs>
              <path id="circle" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0" />
            </defs>
            <text className="fill-current font-sans text-[11.5px] tracking-[0.28em] uppercase">
              <textPath href="#circle">pièce unique · pièce unique ·</textPath>
            </text>
          </svg>
        </div>
      </div>
    </section>
  );
}

export function HeroSkeleton() {
  return (
    <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 pt-10 pb-16 sm:px-6 md:grid-cols-[1.05fr_1fr] md:pt-16 lg:px-8 lg:pb-24">
      <div className="space-y-5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-28 w-full max-w-lg sm:h-40" />
        <Skeleton className="h-16 w-full max-w-md" />
        <div className="flex gap-3">
          <Skeleton className="h-12 w-40 rounded-full" />
          <Skeleton className="h-12 w-40 rounded-full" />
        </div>
      </div>
      <Skeleton className="mx-auto aspect-[5/4] w-full max-w-xl rounded-2xl" />
    </section>
  );
}
