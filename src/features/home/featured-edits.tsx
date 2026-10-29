import { ArrowUpRightIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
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
  const edits = await getEdits();

  return (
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
                <span className="eyebrow text-foreground/70">Edit 0{i + 1}</span>
                <ArrowUpRightIcon
                  className="size-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </div>
              <h3 className="mt-6 text-3xl font-normal italic">{edit.title}</h3>
              <p className="mt-2 text-sm text-foreground/80">{edit.description}</p>
              <p className="mt-1 text-xs text-foreground/70">{edit._count.products} pieces</p>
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
  );
}

export function FeaturedEditsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-3 sm:gap-5">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-[26rem] rounded-2xl" />
      ))}
    </div>
  );
}
