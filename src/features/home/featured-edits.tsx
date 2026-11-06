import { ArrowUpRightIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { FadeIn } from "@/components/motion/fade-in";
import { Skeleton } from "@/components/ui/skeleton";
import { getEdits } from "@/features/catalog/queries";
import { mediaUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";

const toneClass: Record<string, string> = {
  sage: "bg-sage/45",
  sand: "bg-sand",
  rose: "bg-rose/40",
  terracotta: "bg-terracotta/30",
};

export async function FeaturedEdits() {
  await connection();
  const edits = (await getEdits()).filter((edit) => edit._count.products > 0);
  if (edits.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-labelledby="edits-heading">
      <FadeIn>
        <div className="mb-8">
          <p className="eyebrow">Nos sélections</p>
          <h2 id="edits-heading" className="mt-2 text-3xl sm:text-4xl">
            Des ambiances choisies sur le portant
          </h2>
        </div>
      </FadeIn>
      <ul className="grid gap-4 sm:grid-cols-3 sm:gap-5">
        {edits.map((edit, i) => {
          const image = edit.products[0]?.images[0];
          return (
            <li key={edit.id}>
              <Link
                href={`/shop?edit=${edit.slug}`}
                className={cn(
                  "group relative flex h-full flex-col overflow-hidden rounded-2xl p-5 transition-transform duration-300 hover:-translate-y-1",
                  toneClass[edit.tone] ?? "bg-sand",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="eyebrow text-foreground/70">Sélection 0{i + 1}</span>
                  <ArrowUpRightIcon
                    className="size-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-6 text-3xl font-normal italic">{edit.title}</h3>
                <p className="mt-2 text-sm text-foreground/80">{edit.description}</p>
                <p className="mt-1 text-xs text-foreground/70">{edit._count.products} pièces</p>
                {image && (
                  <div className="relative mt-5 aspect-[4/3] overflow-hidden rounded-xl">
                    <Image
                      src={mediaUrl(image.key)}
                      alt={image.alt}
                      fill
                      sizes="(min-width: 640px) 30vw, 90vw"
                      placeholder={image.blurDataUrl ? "blur" : "empty"}
                      blurDataURL={image.blurDataUrl ?? undefined}
                      className="object-cover transition duration-700 group-hover:scale-105"
                    />
                  </div>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function FeaturedEditsSkeleton() {
  return (
    <div className="mx-auto grid max-w-7xl gap-4 px-4 sm:grid-cols-3 sm:gap-5 sm:px-6 lg:px-8">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-[26rem] rounded-2xl" />
      ))}
    </div>
  );
}
